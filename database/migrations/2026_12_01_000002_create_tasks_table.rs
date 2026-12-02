use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("tasks", |table| {
            table.id();
            table.foreign_id("project_id").constrained().cascade_on_delete();
            table.foreign_id("creator_id").references("users").cascade_on_delete();
            table.foreign_id("assignee_id").nullable().references("users").null_on_delete();
            table.string("title");
            table.text("body").default("");
            table.string("status").default("todo");
            table.string("priority").default("medium");
            table.date("due_on").nullable();
            table.timestamp("completed_at").nullable();
            table.timestamps();

            table.index(["project_id", "status"]);
            table.index(["assignee_id", "due_on"]);
        })
        .await?;

    tx.schema()
        .create("comments", |table| {
            table.id();
            table.foreign_id("task_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.text("body");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("attachments", |table| {
            table.id();
            table.foreign_id("task_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("name");
            table.string("path");
            table.big_integer("size");
            table.timestamps();
        })
        .await
}
