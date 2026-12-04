//! One possible solution for tests/async_fix.rs.

async fn upper(name: &str) -> String {
    name.to_uppercase()
}

async fn in_background() -> (String, String) {
    let name = String::from("ship it");
    let copy = name.clone();
    let handle = tokio::spawn(async move { upper(&copy).await });

    (name, handle.await.unwrap())
}

#[tokio::test]
async fn both_have_their_own_text() {
    assert_eq!(in_background().await, ("ship it".to_string(), "SHIP IT".to_string()));
}
