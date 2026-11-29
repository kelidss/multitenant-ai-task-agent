import type { Task } from './types'

// Colors for the department dots. The same name always gets the same color.
const COLORS = ['#6c5dd3', '#f29d38', '#2fb36b', '#e5508a', '#3b9cf2', '#a35ee8', '#14b8a6']

export function departmentColor(name: string): string {
  let hash = 0
  for (const char of name.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return COLORS[hash % COLORS.length]
}

export interface DepartmentCount {
  name: string
  count: number
}

/**
 * Departments of the given tasks with how many tasks each one has. Names are
 * free text in the API, so "ti" and "TI" are grouped (the first spelling wins).
 */
export function countDepartments(tasks: Task[]): DepartmentCount[] {
  const counts = new Map<string, DepartmentCount>()
  for (const task of tasks) {
    const key = task.department.toLowerCase()
    const current = counts.get(key)
    if (current) current.count++
    else counts.set(key, { name: task.department, count: 1 })
  }
  return [...counts.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

export function sameDepartment(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}
