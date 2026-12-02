use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("comments", |table| {
            table.big_integer("likes_count").default(0);
        })
        .await?;

    tx.schema()
        .create("comment_likes", |table| {
            table.id();
            table.foreign_id("comment_id").constrained().cascade_on_delete();
            table.foreign_id("user_id").constrained().cascade_on_delete();

            table.unique(["comment_id", "user_id"]);
        })
        .await
}
