import type { CandidateProfile, Job } from './types'

export interface JobMatch {
  score: number
  matchedSkills: string[]
  missingRequiredSkills: string[]
}

function normalizeSkill(value: string) {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
}

export function calculateJobMatch(job: Job, profile: CandidateProfile): JobMatch {
  const candidateSkills = new Set(profile.skills.map(normalizeSkill))
  const matchedSkills = job.skills.filter((skill) => candidateSkills.has(normalizeSkill(skill)))
  const missingRequiredSkills = job.skills.filter((skill) => !candidateSkills.has(normalizeSkill(skill)))
  const skillRatio = job.skills.length ? matchedSkills.length / job.skills.length : 0

  return {
    score: Math.max(20, Math.round(20 + skillRatio * 80)),
    matchedSkills,
    missingRequiredSkills,
  }
}
