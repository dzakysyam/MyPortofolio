use serde::Deserialize;
use std::collections::BTreeMap;
#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Contact {
    pub name: String,
    pub company: String,
    pub email: String,
    pub message: String,
    pub lang: String,
    pub website: String,
}
impl Contact {
    pub fn errors(&self) -> BTreeMap<&'static str, &'static str> {
        let mut errors = BTreeMap::new();
        for (key, val, min, max) in [
            ("name", &self.name, 2, 80),
            ("email", &self.email, 5, 120),
            ("company", &self.company, 0, 120),
            ("message", &self.message, 10, 2000),
        ] {
            if !(min..=max).contains(&val.trim().chars().count()) {
                errors.insert(key, "invalid");
            }
        }
        let email = self.email.trim();
        if email.chars().any(char::is_whitespace)
            || !email.split_once('@').is_some_and(|(a, b)| {
                !a.is_empty()
                    && !b.contains('@')
                    && b.contains('.')
                    && b.split('.').all(|s| !s.is_empty())
            })
        {
            errors.insert("email", "invalid");
        }
        if !matches!(self.lang.as_str(), "" | "id" | "en") {
            errors.insert("lang", "invalid");
        }
        errors
    }
}
pub const TABLES: [(&str, &str); 10] = [
    ("profile", "profile"),
    ("profile_link", "links"),
    ("profile_stat", "stats"),
    ("project", "projects"),
    ("experience", "experiences"),
    ("focus_area", "focus"),
    ("achievement", "achievements"),
    ("skill_group", "skills"),
    ("organization", "organizations"),
    ("gallery_item", "gallery"),
];
pub fn table_allowed(name: &str) -> bool {
    TABLES.iter().any(|(t, _)| *t == name)
}
