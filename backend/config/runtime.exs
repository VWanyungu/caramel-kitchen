# config/runtime.exs — Production secrets loaded at startup

import Config

if config_env() == :prod do
  database_url =
    System.get_env("DATABASE_URL") ||
      "postgres://postgres:postgres@127.0.0.1:5432/caramel_kitchen_prod"

  pool_size = String.to_integer(System.get_env("POOL_SIZE", "3"))

  socket_options = if System.get_env("ECTO_IPV6") == "true", do: [:inet6], else: []

  ssl_enabled =
    case System.get_env("DATABASE_SSL") do
      "true" ->
        true

      "false" ->
        false

      nil ->
        String.contains?(database_url, "supabase") or String.contains?(database_url, "render") or
          String.contains?(database_url, "sslmode=require")
    end

  config :caramel_kitchen, CaramelKitchen.Repo,
    url: database_url,
    pool_size: pool_size,
    prepare: :unnamed,
    ssl: ssl_enabled,
    ssl_opts: if(ssl_enabled, do: [verify: :verify_none], else: []),
    socket_options: socket_options,
    queue_target: 5_000,
    queue_interval: 1_000,
    migration_timestamps: [type: :utc_datetime],
    parameters: [
      application_name: "caramel_kitchen"
    ]

  secret_key_base =
    System.get_env("SECRET_KEY_BASE") ||
      "8U5xQ9b7eT1w4V6y8Z0a2B4c6D8e0F2g4H6i8J0k2L4m6N8o0P2q4R6s8T0u2V4w6X8y0Z"

  host = System.get_env("PHX_HOST", "caramelkitchen.app")
  port = String.to_integer(System.get_env("PORT", "4000"))

  config :caramel_kitchen, CaramelKitchenWeb.Endpoint,
    url: [host: host, port: 443, scheme: "https"],
    http: [ip: {0, 0, 0, 0}, port: port],
    secret_key_base: secret_key_base,
    server: true

  prod_allowed_origins =
    case System.get_env("ALLOWED_ORIGINS") do
      nil ->
        [
          "https://caramelkitchen.app",
          "https://www.caramelkitchen.app",
          "https://admin.caramelkitchen.app",
          "https://caramel-kitchen.vercel.app",
          "https://caramel-kitchen.vercel.app/"
        ]

      origins ->
        String.split(origins, ",") |> Enum.map(&String.trim/1)
    end

  config :caramel_kitchen,
    redis_url: System.get_env("REDIS_URL", "redis://localhost:6379"),
    redis_host: System.get_env("REDIS_HOST", "localhost"),
    openai_api_key: System.get_env("OPENAI_API_KEY", "sk-placeholder"),
    s3_bucket: System.get_env("S3_BUCKET", "caramel-kitchen-videos"),
    cdn_url: System.get_env("CDN_URL", "https://cdn.caramelkitchen.app"),
    app_url: "https://#{host}",
    allowed_origins: prod_allowed_origins,
    stripe_webhook_secret: System.get_env("STRIPE_WEBHOOK_SECRET", "whsec_placeholder"),
    stripe_premium_price_id: System.get_env("STRIPE_PREMIUM_PRICE_ID", "price_placeholder"),
    stripe_creator_price_id: System.get_env("STRIPE_CREATOR_PRICE_ID", "price_placeholder")

  config :caramel_kitchen, CaramelKitchen.Auth.Guardian,
    secret_key: System.get_env("GUARDIAN_SECRET_KEY") || secret_key_base

  config :stripity_stripe,
    api_key: System.get_env("STRIPE_SECRET_KEY", "sk_test_placeholder"),
    webhook_secret: System.get_env("STRIPE_WEBHOOK_SECRET", "whsec_placeholder")

  config :ex_aws,
    access_key_id: System.get_env("AWS_ACCESS_KEY_ID", "dummy_key"),
    secret_access_key: System.get_env("AWS_SECRET_ACCESS_KEY", "dummy_secret"),
    region: System.get_env("AWS_REGION", "eu-west-1")

  config :sentry,
    dsn: System.get_env("SENTRY_DSN"),
    included_environments: [:prod]
end

if config_env() == :dev do
  dev_db_url = System.get_env("DATABASE_URL")

  dev_repo_config =
    if dev_db_url do
      [url: dev_db_url]
    else
      [
        username: System.get_env("POSTGRES_USER", "postgres"),
        password: System.get_env("POSTGRES_PASSWORD", "postgres"),
        hostname: System.get_env("POSTGRES_HOST", "localhost"),
        port: String.to_integer(System.get_env("POSTGRES_PORT", "5432")),
        database: System.get_env("POSTGRES_DB", "caramel_kitchen_dev")
      ]
    end

  config :caramel_kitchen,
         CaramelKitchen.Repo,
         dev_repo_config ++
           [
             stacktrace: true,
             show_sensitive_data_on_connection_error: true,
             pool_size: 10
           ]

  config :caramel_kitchen, CaramelKitchenWeb.Endpoint,
    http: [ip: {0, 0, 0, 0}, port: 4000],
    check_origin: false,
    code_reloader: true,
    debug_errors: true,
    secret_key_base: "dev_secret_key_base_caramel_kitchen_at_least_64_chars_long_ok",
    watchers: []

  dev_allowed_origins =
    case System.get_env("ALLOWED_ORIGINS") do
      nil ->
        [
          "http://localhost:3000",
          "http://localhost:4000",
          "http://localhost:5173",
          "http://127.0.0.1:3000",
          "http://127.0.0.1:4000",
          "http://127.0.0.1:5173",
          "https://caramel-kitchen.vercel.app",
          "https://caramel-kitchen.vercel.app/"
        ]

      origins ->
        String.split(origins, ",") |> Enum.map(&String.trim/1)
    end

  config :caramel_kitchen,
    redis_url: System.get_env("REDIS_URL", "redis://localhost:6379"),
    openai_api_key: System.get_env("OPENAI_API_KEY", "sk-dev-placeholder"),
    s3_bucket: "caramel-kitchen-dev",
    cdn_url: "http://localhost:9000",
    app_url: "http://localhost:4000",
    allowed_origins: dev_allowed_origins,
    dev_routes: true

  config :logger, level: :debug
end

if config_env() == :test do
  config :caramel_kitchen, CaramelKitchen.Repo,
    username: System.get_env("POSTGRES_USER", "postgres"),
    password: System.get_env("POSTGRES_PASSWORD", "postgres"),
    hostname: System.get_env("POSTGRES_HOST", "localhost"),
    port: String.to_integer(System.get_env("POSTGRES_PORT", "5432")),
    database: "caramel_kitchen_test#{System.get_env("MIX_TEST_PARTITION")}",
    pool: Ecto.Adapters.SQL.Sandbox,
    pool_size: 10

  config :caramel_kitchen, CaramelKitchenWeb.Endpoint,
    http: [ip: {127, 0, 0, 1}, port: 4002],
    secret_key_base: "test_secret_key_base_caramel_kitchen_at_least_64_chars_long",
    server: false

  config :caramel_kitchen,
    openai_api_key: "sk-test-placeholder",
    s3_bucket: "caramel-kitchen-test",
    app_url: "http://localhost:4002"

  config :logger, level: :warning
end

# Outgoing mail for releases. Without SMTP_HOST no adapter is set and emails fail.
if config_env() == :prod and System.get_env("SMTP_HOST") do
  config :caramel_kitchen, CaramelKitchen.Mailer,
    adapter: Swoosh.Adapters.SMTP,
    relay: System.get_env("SMTP_HOST"),
    port: String.to_integer(System.get_env("SMTP_PORT", "587")),
    tls: :if_available

  # The SMTP adapter rejects a nil username, so set credentials only when given.
  if username = System.get_env("SMTP_USERNAME") do
    config :caramel_kitchen, CaramelKitchen.Mailer,
      username: username,
      password: System.fetch_env!("SMTP_PASSWORD")
  end
end
