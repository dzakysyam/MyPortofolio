export type Lang = 'id' | 'en'
export type Translate = (id: string, en: string) => string
export interface Project {
  slug: string
  title: string
  subtitle: string
  role: string
  summary: string
  points: string[]
  year: string
  stack: string[]
  image: string | null
  imageAlt: string | null
  accent: string
  featured: boolean
  repo?: string | null
  evidence?: string | null
  evidence_note?: string | null
}
export interface Photo {
  slug: string
  src: string
  thumb: string
  width: number
  height: number
  year: string
  category: string
  caption: string
}
export type Profile = {
  fullName: string
  shortName: string
  photo: string
  photoAlt: string
  roles: string[]
  headline: string
  summary: string
  email: string
  phone: string
  location: string
  cvUrl: string | null
  links: { label: string; url: string; kind: string }[]
  stats: { value: string; label: string }[]
}
export interface Portfolio {
  lang: Lang
  profile: Profile
  projects: Project[]
  gallery: Photo[]
  focus: { title: string; body: string; code: string }[]
  experiences: {
    org: string
    slug: string
    role: string
    start: string
    end: string | null
    points: string[]
    summary: string
    tags: string[]
    logo: string | null
  }[]
  organizations: { org: string; role: string; year: string; summary: string }[]
  achievements: {
    title: string
    issuer: string
    year: string
    detail: string
    highlight: boolean
  }[]
  skills: { code: string; name: string; items: string[] }[]
}
