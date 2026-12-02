use laravel::mail::{Attachment, Mailable};

/// Sent by the onboarding workflow right after sign-up...
#[derive(Mailable)]
#[mail(subject = "Welcome aboard, {name}!")]
pub struct Welcome {
    pub name: String,
    pub action_url: String,
}

/// Sent by the onboarding workflow two days later, only if the user hasn't created a task yet...
#[derive(Mailable)]
#[mail(subject = "Three ways to get the most out of Shipyard")]
pub struct GettingStartedTips {
    pub name: String,
    pub action_url: String,
}

#[derive(Mailable)]
#[mail(subject = "{assigner} assigned you “{task_title}”")]
pub struct TaskAssignedEmail {
    pub name: String,
    pub assigner: String,
    pub task_title: String,
    pub project_name: String,
    pub action_url: String,
}

#[derive(Mailable)]
#[mail(subject = "You have tasks due tomorrow")]
pub struct DueSoon {
    pub name: String,
    pub titles: Vec<String>,
    pub action_url: String,
}

#[derive(Mailable)]
#[mail(subject = "Review requested: “{task_title}”")]
pub struct ReviewRequested {
    pub name: String,
    pub task_title: String,
    pub action_url: String,
    pub approve_url: String,
}

#[derive(Mailable)]
#[mail(subject = "Your export of {project_name} is ready")]
pub struct ExportReady {
    pub name: String,
    pub project_name: String,
    #[mail(attach)]
    pub csv: Attachment,
}
