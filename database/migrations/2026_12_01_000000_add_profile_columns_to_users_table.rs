use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("avatar_path").nullable();
            table.boolean("is_admin").default(false);
            table.string("api_token").length(64).nullable();
            table.json("preferences").default(r#"{"theme":"system","digest":true,"learning_mode":true}"#);
        })
        .await?;

    tx.schema()
        .alter("users", |table| {
            table.unique(["api_token"]);
        })
        .await
}
