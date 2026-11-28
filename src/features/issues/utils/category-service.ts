import { prisma } from '@/lib/prisma';
import {
  CORE_CATEGORIES,
  findCoreCategoryForDepartmentName,
  getCategoryEmoji,
  getCategoryTicketPrefix,
  humanizeCategoryKey,
  toCategoryKey,
  type IssueCategoryOption,
} from '@/features/issues/utils/categories';

export async function listDynamicCategories(): Promise<{
  categories: IssueCategoryOption[];
  reportable: IssueCategoryOption[];
}> {
  const [operationalDepts, storedRules, issueCategoryGroups] = await Promise.all([
    prisma.department.findMany({
      where: { isOperational: true },
      select: { id: true, name: true, isOperational: true },
      orderBy: { name: 'asc' },
    }),
    prisma.categoryRoutingRule.findMany({
      include: {
        department: { select: { id: true, name: true, isOperational: true } },
      },
    }),
    prisma.issue.groupBy({
      by: ['category'],
      _count: { _all: true },
    }),
  ]);

  const deptById = new Map(operationalDepts.map((d) => [d.id, d]));
  const ruleByCategory = new Map(storedRules.map((r) => [toCategoryKey(r.category), r]));

  const map = new Map<string, IssueCategoryOption>();

  // 1. Register core categories first, honoring routing rules and renamed core departments
  for (const core of CORE_CATEGORIES) {
    const rule = ruleByCategory.get(core.value);
    let matchedDept: { id: string; name: string } | undefined;

    if (rule?.department?.isOperational) {
      matchedDept = { id: rule.department.id, name: rule.department.name };
    } else if (!rule) {
      matchedDept = operationalDepts.find((d) =>
        core.aliases.some((alias) => alias.toLowerCase() === d.name.toLowerCase())
      );
    }

    // If a stored rule routes this core category directly to an operational department,
    // reflect that department's live name when it's a renamed core department or direct 1:1.
    const linkedIsAliasOrCustom =
      matchedDept &&
      (core.aliases.some((a) => a.toLowerCase() === matchedDept.name.toLowerCase()) ||
        Boolean(rule?.department?.isOperational));

    const label = linkedIsAliasOrCustom && matchedDept ? matchedDept.name : core.defaultLabel;

    map.set(core.value, {
      value: core.value,
      label,
      emoji: core.emoji,
      prefix: core.prefix,
      departmentId: matchedDept?.id ?? null,
      departmentName: matchedDept?.name ?? null,
      isOperational: Boolean(matchedDept),
      isCore: true,
      isReportable: true,
    });
  }

  // 2. Register every operational department (e.g. "Lab", "IT Support", etc.)
  for (const dept of operationalDepts) {
    const mappedCore = findCoreCategoryForDepartmentName(dept.name);
    const key = mappedCore ?? toCategoryKey(dept.name);
    if (!key) continue;

    if (map.has(key)) {
      const existing = map.get(key)!;
      if (!existing.departmentId) {
        map.set(key, {
          ...existing,
          label: dept.name,
          departmentId: dept.id,
          departmentName: dept.name,
          isOperational: true,
        });
      }
      continue;
    }

    const rule = ruleByCategory.get(key);
    const effectiveDept =
      rule?.department?.isOperational ? deptById.get(rule.department.id) ?? dept : dept;

    map.set(key, {
      value: key,
      label: dept.name,
      emoji: getCategoryEmoji(key),
      prefix: getCategoryTicketPrefix(key),
      departmentId: effectiveDept.id,
      departmentName: effectiveDept.name,
      isOperational: true,
      isCore: false,
      isReportable: true,
    });
  }

  // 3. Include any non-empty categories from stored routing rules
  for (const rule of storedRules) {
    const key = toCategoryKey(rule.category);
    if (!key || map.has(key)) continue;
    const activeDept = rule.department?.isOperational ? rule.department : null;
    map.set(key, {
      value: key,
      label: activeDept?.name ?? humanizeCategoryKey(key),
      emoji: getCategoryEmoji(key),
      prefix: getCategoryTicketPrefix(key),
      departmentId: activeDept?.id ?? null,
      departmentName: activeDept?.name ?? null,
      isOperational: Boolean(activeDept),
      isCore: false,
      isReportable: Boolean(activeDept || !rule.autoAssign),
    });
  }

  // 4. Include historical issue categories so filter bars & analytics never drop old records
  for (const row of issueCategoryGroups) {
    const key = toCategoryKey(row.category);
    if (!key || map.has(key)) continue;
    map.set(key, {
      value: key,
      label: humanizeCategoryKey(key),
      emoji: getCategoryEmoji(key),
      prefix: getCategoryTicketPrefix(key),
      departmentId: null,
      departmentName: null,
      isOperational: false,
      isCore: false,
      isReportable: false,
    });
  }

  const all = Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  const reportable = all.filter((c) => c.isReportable);

  return { categories: all, reportable };
}
