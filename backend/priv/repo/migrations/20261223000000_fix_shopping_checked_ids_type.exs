defmodule CaramelKitchen.Repo.Migrations.FixShoppingCheckedIdsType do
  use Ecto.Migration

  # checked_ids holds item indexes. As uuid[] nothing could ever be stored, so no data is lost.
  def up do
    alter table(:shopping_lists) do
      remove :checked_ids
      add :checked_ids, {:array, :integer}, default: []
    end
  end

  def down do
    alter table(:shopping_lists) do
      remove :checked_ids
      add :checked_ids, {:array, :uuid}, default: []
    end
  end
end
