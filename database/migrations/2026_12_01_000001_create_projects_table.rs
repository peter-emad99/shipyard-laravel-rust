use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("projects", |table| {
            table.id();
            table.foreign_id("owner_id").references("users").cascade_on_delete();
            table.string("name");
            table.string("slug").unique();
            table.text("description").nullable();
            table.string("color").default("indigo");
            table.string("webhook_url").nullable();
            table.text("webhook_secret").nullable();
            table.timestamp("archived_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("project_user", |table| {
            table.foreign_id("project_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("role").default("editor");
            table.timestamps();

            table.unique(["project_id", "user_id"]);
        })
        .await
}
