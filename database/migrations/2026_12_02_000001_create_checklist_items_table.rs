use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("checklist_items", |table| {
            table.id();
            table.foreign_id("task_id").constrained().cascade_on_delete();
            table.string("title");
            table.boolean("done").default(false);
        })
        .await
}
