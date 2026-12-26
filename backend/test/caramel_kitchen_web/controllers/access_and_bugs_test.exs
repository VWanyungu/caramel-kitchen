defmodule CaramelKitchenWeb.AccessAndBugsTest do
  use CaramelKitchenWeb.ConnCase, async: false

  alias CaramelKitchen.{Accounts, Repo}
  alias CaramelKitchen.Auth.Guardian
  alias CaramelKitchen.MealPlans.MealPlan
  alias CaramelKitchen.Recipes.Recipe
  alias CaramelKitchen.Shopping.ShoppingList

  defp as(user), do: authenticate_conn(build_conn(), user)

  defp shopping_list(user) do
    Repo.insert!(%ShoppingList{user_id: user.id, name: "Mine", items: [%{"name" => "rice"}]})
  end

  describe "shopping lists" do
    test "only the owner can show or delete" do
      owner = insert(:user)
      list = shopping_list(owner)

      assert json_response(get(as(insert(:user)), "/api/v1/shopping/#{list.id}"), 404)
      assert json_response(delete(as(insert(:user)), "/api/v1/shopping/#{list.id}"), 404)
      assert json_response(get(as(owner), "/api/v1/shopping/#{list.id}"), 200)
      assert response(delete(as(owner), "/api/v1/shopping/#{list.id}"), 204)
    end

    test "POST creates a list owned by the caller, ignoring a user_id in the body" do
      user = insert(:user)

      conn =
        post(as(user), "/api/v1/shopping", %{
          "name" => "Party",
          "items" => [%{"name" => "rice", "quantity" => 1, "unit" => "kg"}],
          "user_id" => insert(:user).id
        })

      id = json_response(conn, 201)["data"]["id"]
      assert Repo.get!(ShoppingList, id).user_id == user.id
    end

    test "items can be checked and unchecked" do
      user = insert(:user)
      path = "/api/v1/shopping/#{shopping_list(user).id}"

      assert json_response(patch(as(user), "#{path}/check/0"), 200)["data"]["checked_ids"] == [0]
      assert json_response(patch(as(user), "#{path}/uncheck/0"), 200)["data"]["checked_ids"] == []
    end
  end

  describe "meal plans" do
    test "another premium user cannot show, swap, read, shop from or delete a plan" do
      owner = insert(:premium_user)
      plan = insert(:meal_plan, user_id: owner.id)
      path = "/api/v1/meal-plans/#{plan.id}"
      other = insert(:premium_user)

      assert_error_sent 404, fn -> get(as(other), path) end
      assert_error_sent 404, fn -> get(as(other), "#{path}/shopping") end
      assert_error_sent 404, fn -> get(as(other), "#{path}/macros/0") end

      assert_error_sent 404, fn ->
        patch(as(other), "#{path}/swap", %{day_offset: "0", slot: "lunch"})
      end

      assert_error_sent 404, fn -> delete(as(other), path) end
      assert Repo.get(MealPlan, plan.id)

      assert json_response(get(as(owner), path), 200)
      assert json_response(get(as(owner), "#{path}/shopping"), 200)
      assert response(delete(as(owner), path), 204)
    end
  end

  describe "courses" do
    test "create, list, show and update return JSON to the owner" do
      user = insert(:user)

      conn = post(as(user), "/api/v1/courses", %{name: "Dinner", courses: %{main: []}})
      assert %{"id" => id, "name" => "Dinner", "guest_count" => 4} = json_response(conn, 201)["data"]

      assert [%{"id" => ^id}] = json_response(get(as(user), "/api/v1/courses"), 200)["data"]
      assert json_response(get(as(user), "/api/v1/courses/#{id}"), 200)

      conn = put(as(user), "/api/v1/courses/#{id}", %{name: "Lunch"})
      assert json_response(conn, 200)["data"]["name"] == "Lunch"
    end

    test "another user cannot show, update or delete" do
      owner = insert(:user)
      conn = post(as(owner), "/api/v1/courses", %{name: "Dinner"})
      path = "/api/v1/courses/#{json_response(conn, 201)["data"]["id"]}"

      assert json_response(get(as(insert(:user)), path), 404)
      assert json_response(put(as(insert(:user)), path, %{name: "Hacked"}), 404)
      assert json_response(delete(as(insert(:user)), path), 404)
      assert response(delete(as(owner), path), 204)
    end
  end

  describe "AI" do
    setup do
      bypass = Bypass.open()
      Application.put_env(:caramel_kitchen, :openai_url, "http://localhost:#{bypass.port}/chat")
      on_exit(fn -> Application.delete_env(:caramel_kitchen, :openai_url) end)
      {:ok, bypass: bypass}
    end

    defp stream_reply(bypass, tokens) do
      Bypass.expect(bypass, fn conn ->
        conn = Plug.Conn.send_chunked(conn, 200)

        events =
          Enum.map(tokens, &"data: #{Jason.encode!(%{choices: [%{delta: %{content: &1}}]})}\n\n")

        Enum.reduce(events ++ ["data: [DONE]\n\n"], conn, fn event, conn ->
          {:ok, conn} = Plug.Conn.chunk(conn, event)
          conn
        end)
      end)
    end

    test "chat returns the streamed reply", %{bypass: bypass} do
      stream_reply(bypass, ["Hello ", "chef"])
      conn = post(as(insert(:premium_user)), "/api/v1/ai/chat", %{message: "hi"})
      assert json_response(conn, 200)["data"]["reply"] == "Hello chef"
    end

    test "an OpenAI error is a 503, not an empty reply", %{bypass: bypass} do
      Bypass.expect(bypass, &Plug.Conn.resp(&1, 401, "{}"))
      conn = post(as(insert(:premium_user)), "/api/v1/ai/chat", %{message: "hi"})
      assert json_response(conn, 503)["error"] == "ai_unavailable"
    end

    test "history and clear only touch the caller's own session", %{bypass: bypass} do
      stream_reply(bypass, ["secret"])
      owner = insert(:premium_user)
      other = insert(:premium_user)
      post(as(owner), "/api/v1/ai/chat", %{message: "hi", session_id: "s1"})

      history = fn user ->
        json_response(get(as(user), "/api/v1/ai/history/s1"), 200)["data"]["messages"]
      end

      assert history.(other) == []
      delete(as(other), "/api/v1/ai/session/s1")
      assert [_, _] = history.(owner)
    end
  end

  describe "AI query log" do
    test "stores a row" do
      user = insert(:premium_user)

      CaramelKitchen.AI.QueryLogger.log(%{user_id: user.id, query_type: "chat", prompt: "hi"})

      assert Repo.aggregate("ai_queries", :count) == 1
    end
  end

  describe "draft recipes" do
    test "public show hides anything not live" do
      for status <- ~w(draft scheduled archived) do
        recipe = insert(:recipe, status: status)
        assert json_response(get(build_conn(), "/api/v1/recipes/#{recipe.id}"), 404)
      end

      assert json_response(get(build_conn(), "/api/v1/recipes/#{insert(:recipe).id}"), 200)
    end

    test "the admin endpoint returns everything the edit form needs" do
      recipe = insert(:draft_recipe)
      admin = insert(:user, role: "admin")
      data = json_response(get(as(admin), "/api/v1/admin/recipes/#{recipe.id}"), 200)["data"]

      assert length(data["ingredients"]) == 3
      assert length(data["steps"]) == 3
      assert data["serving_size"] == 2
    end
  end

  describe "publishing" do
    defp publish(recipe) do
      path = "/api/v1/admin/recipes/#{recipe.id}/publish"
      json_response(post(as(insert(:user, role: "admin")), path), 200)["data"]
    end

    test "publishing a draft makes it live" do
      recipe = insert(:draft_recipe, video_url: "http://example.com/v.mp4")

      assert publish(recipe)["status"] == "live"
      assert Repo.get!(Recipe, recipe.id).status == "live"
    end

    test "a future scheduled_at reports and stores scheduled" do
      at = DateTime.utc_now() |> DateTime.add(3600) |> DateTime.truncate(:second)
      recipe = insert(:draft_recipe, video_url: "http://example.com/v.mp4", scheduled_at: at)

      Oban.Testing.with_testing_mode(:manual, fn ->
        assert publish(recipe)["status"] == "scheduled"
      end)

      assert Repo.get!(Recipe, recipe.id).status == "scheduled"
    end
  end

  describe "saved recipes" do
    test "a save shows up in /me/saved, once" do
      user = insert(:user)
      recipe = insert(:recipe)

      for _ <- 1..2 do
        assert json_response(post(as(user), "/api/v1/recipes/#{recipe.id}/save"), 200)
      end

      assert [%{"recipe" => %{"id" => id}}] =
               json_response(get(as(user), "/api/v1/me/saved"), 200)["data"]

      assert id == recipe.id
    end

    test "a draft cannot be saved" do
      path = "/api/v1/recipes/#{insert(:draft_recipe).id}/save"
      assert json_response(post(as(insert(:user)), path), 404)
    end
  end

  describe "analytics and readiness" do
    test "admin analytics and system stats respond for every period" do
      admin = insert(:user, role: "admin", taste_survey_done: true)
      insert(:recipe, creator_id: admin.id)

      for period <- ~w(last_7_days last_30_days all_time),
          path <- ["", "/recipes", "/ai"] do
        assert json_response(get(as(admin), "/api/v1/admin/analytics#{path}?period=#{period}"), 200)
      end

      taste = json_response(get(as(admin), "/api/v1/admin/analytics/taste"), 200)["data"]
      assert length(taste["avg_vector"]) == 8
      assert json_response(get(as(admin), "/api/v1/superadmin/system/stats"), 200)
    end

    test "/ready reports ready" do
      assert json_response(get(build_conn(), "/ready"), 200)["status"] == "ready"
    end
  end

  describe "meal plan generation" do
    test "stores the plan the model returns" do
      bypass = Bypass.open()
      Application.put_env(:caramel_kitchen, :openai_url, "http://localhost:#{bypass.port}/chat")
      on_exit(fn -> Application.delete_env(:caramel_kitchen, :openai_url) end)

      recipes = insert_list(7, :recipe)
      meal = %{slot: "lunch", recipe_id: hd(recipes).id, servings: 1}
      content = Jason.encode!(%{days: [%{date_offset: 0, meals: [meal]}]})

      Bypass.expect(bypass, fn conn ->
        conn
        |> Plug.Conn.put_resp_content_type("application/json")
        |> Plug.Conn.resp(200, Jason.encode!(%{choices: [%{message: %{content: content}}]}))
      end)

      user = insert(:premium_user)
      conn = post(as(user), "/api/v1/meal-plans/generate", %{goal_type: "balanced"})
      assert [%{"date_offset" => 0}] = json_response(conn, 201)["data"]["days"]
    end
  end

  describe "deactivated users" do
    test "existing access and refresh tokens stop working" do
      user = insert(:user)
      {:ok, tokens} = Guardian.generate_tokens(user)
      {:ok, _} = Accounts.deactivate_user(user)

      conn = put_req_header(build_conn(), "authorization", "Bearer #{tokens.access_token}")
      assert json_response(get(conn, "/api/v1/me"), 401)

      conn = post(build_conn(), "/api/v1/auth/refresh", %{refresh_token: tokens.refresh_token})
      assert json_response(conn, 401)
    end

    test "DELETE /me deactivates" do
      user = insert(:user)
      assert response(delete(as(user), "/api/v1/me"), 204)
      assert Repo.reload!(user).deactivated_at
    end
  end

  describe "frontend integration fields and pagination" do
    test "GET /api/v1/recipes supports offset and returns next after_id cursor" do
      for i <- 1..4 do
        insert(:recipe, status: "live", title: "Paginated #{i}", engagement_score: i * 1.0)
      end

      page1 = json_response(get(build_conn(), "/api/v1/recipes?limit=2&offset=0"), 200)
      page2 = json_response(get(build_conn(), "/api/v1/recipes?limit=2&offset=2"), 200)

      assert length(page1["data"]) == 2
      assert length(page2["data"]) == 2
      assert page1["meta"]["after_id"] == List.last(page1["data"])["id"]
      refute hd(page1["data"])["id"] == hd(page2["data"])["id"]
    end

    test "PUT /api/v1/me returns updated avatar_url" do
      user = insert(:user)

      conn =
        put(as(user), "/api/v1/me", %{
          name: "Updated Name",
          avatar_url: "https://example.com/avatar.png"
        })

      data = json_response(conn, 200)["data"]
      assert data["name"] == "Updated Name"
      assert data["avatar_url"] == "https://example.com/avatar.png"
    end
  end
end
