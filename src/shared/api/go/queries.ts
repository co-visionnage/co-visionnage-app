import type {
  FamilyDto,
  HistoryEntryDto,
  MemberDto,
  RecommendationDto,
  SeriesDto,
} from './dto';
import type {
  FamilyAchievements,
  FamilyMember,
  FamilyStats,
  Recommendation,
  WatchHistoryEntry,
} from '@/shared/types';

import {
  toHistoryEntry,
  toMember,
  toMemberships,
  toRecommendation,
  toSeries,
} from './dto';
import { apiJson, apiJsonOrUndefined } from './server';
import { requireCurrentUser } from './session';

const familyPath = (familyId: string) =>
  `/families/${encodeURIComponent(familyId)}`;
const seriesPath = (seriesId: string) =>
  `/series/${encodeURIComponent(seriesId)}`;

async function listFamilies() {
  return toMemberships(await apiJson<FamilyDto[]>('/families'));
}

export async function getCurrentMembership() {
  await requireCurrentUser();
  const memberships = await listFamilies();
  return memberships[0];
}

export async function getFamilySeries(familyId: string) {
  const list = await apiJson<SeriesDto[]>(`${familyPath(familyId)}/series`);
  return list.map((dto) => toSeries(dto));
}

export async function getSeriesById(seriesId: string) {
  const dto = await apiJsonOrUndefined<SeriesDto>(seriesPath(seriesId));
  if (!dto) return;

  return { familyId: dto.familyId, series: toSeries(dto) };
}

export async function getHomePageData(preferredFamilyId?: string) {
  const user = await requireCurrentUser();
  const memberships = await listFamilies();

  if (memberships.length === 0) {
    return { user, memberships, membership: undefined, series: [] };
  }

  const membership =
    memberships.find((entry) => entry.family.id === preferredFamilyId) ??
    memberships[0];

  return {
    user,
    memberships,
    membership,
    series: await getFamilySeries(membership.family.id),
  };
}

export async function getFamilyMembers(
  familyId: string,
): Promise<FamilyMember[]> {
  const members = await apiJson<MemberDto[]>(`${familyPath(familyId)}/members`);
  return members.map((member) => toMember(member));
}

export async function getFamilyStats(familyId: string): Promise<FamilyStats> {
  return apiJson<FamilyStats>(`${familyPath(familyId)}/stats`);
}

export async function getFamilyAchievements(
  familyId: string,
): Promise<FamilyAchievements> {
  return apiJson<FamilyAchievements>(`${familyPath(familyId)}/achievements`);
}

export async function getRecommendations(
  familyId: string,
): Promise<Recommendation[]> {
  const list = await apiJson<RecommendationDto[]>(
    `${familyPath(familyId)}/recommendations`,
  );
  return list.map((dto) => toRecommendation(dto));
}

export async function getWatchHistory(
  familyId: string,
  offset = 0,
): Promise<{ entries: WatchHistoryEntry[]; hasMore: boolean }> {
  const page = await apiJson<{ entries: HistoryEntryDto[]; hasMore: boolean }>(
    `${familyPath(familyId)}/history?offset=${offset}`,
  );
  return {
    entries: page.entries.map((dto) => toHistoryEntry(dto)),
    hasMore: page.hasMore,
  };
}
