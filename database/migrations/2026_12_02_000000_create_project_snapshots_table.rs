use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("project_snapshots", |table| {
            table.foreign_id("project_id").constrained().cascade_on_delete();
            table.date("day");
            table.big_integer("open_tasks");
            table.big_integer("done_tasks");

            table.unique(["project_id", "day"]);
        })
        .await
}
