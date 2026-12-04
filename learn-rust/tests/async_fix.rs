//! The background task may outlive the function, so it can't borrow from it. Fix it, and
//! keep `name` usable afterwards.
//! Run: cargo test --test async_fix

async fn upper(name: &str) -> String {
    name.to_uppercase()
}

async fn in_background() -> (String, String) {
    let name = String::from("ship it");
    let handle = tokio::spawn(async { upper(&name).await });

    (name, handle.await.unwrap())
}

#[tokio::test]
async fn both_have_their_own_text() {
    assert_eq!(in_background().await, ("ship it".to_string(), "SHIP IT".to_string()));
}
