// Kompilasi ulang bila ada migrasi baru
fn main() {
    println!("cargo:rerun-if-changed=../database/migrations");
}
