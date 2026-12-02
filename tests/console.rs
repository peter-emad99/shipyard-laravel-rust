use app::models::{Project, Task, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn overdue_tasks_are_listed_and_fail_the_command(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = create!(Project {
        owner: &owner,
        name: "Launch",
        color: "rose",
        description: "Ship it."
    })
    .await?;
    let yesterday = laravel::now().date().yesterday()?;

    create!(Task {
        project: &project,
        creator: &owner,
        title: "Send the invoices",
        due_on: Some(yesterday),
    })
    .await?;

    app.command("tasks:overdue")
        .await
        .assert_exit_code(1)
        .assert_output_contains("Send the invoices")
        .assert_error_output_contains("1 overdue task(s).");

    Ok(())
}

#[laravel::test]
async fn nothing_overdue_succeeds(app: Application) {
    app.command("tasks:overdue")
        .await
        .assert_successful()
        .assert_error_output_contains("Nothing is overdue.");
}
