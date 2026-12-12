import { withEventRatings } from "../utils/ratings";
import { savedEventsWhere } from "../utils/savedEvents";
import { saveableEventsWhere } from "../utils/savedEvents";
import { endedEventsWhere } from "../utils/eventLifecycle";
import { buildPreferences, rankRecommendations } from "../utils/recommendations";
import { activeEventsWhere } from "../utils/eventLifecycle";
import { Request, Response } from "express";
import prisma from "../prisma";

const eventInclude = {
  category: true,
  categories: true,
  createdBy: { select: { id: true, name: true } },
  _count: { select: { registrations: true } },
};

const UPCOMING_LIMIT = 6;
const DISCOVERY_LIMIT = 3;

export async function getMyDashboard(req: Request, res: Response) {
  const userId = req.userId!;
  const now = new Date();
  res.setHeader("Cache-Control", "private, no-store");
  const [preferencesUser, savedSignals, pastSignals] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { interests: { select: { id: true, name: true } } } }),
    prisma.event.findMany({ where: { AND: [savedEventsWhere(userId, now)], cancelledAt: null, createdByUserId: { not: userId } }, select: { category: true, categories: true }, orderBy: [{ date: "desc" }, { id: "asc" }], take: 100 }),
    prisma.event.findMany({ where: { AND: [saveableEventsWhere(userId, now), endedEventsWhere(now)], cancelledAt: null, createdByUserId: { not: userId }, registrations: { some: { userId, status: "CONFIRMED" } } }, select: { category: true, categories: true }, orderBy: [{ date: "desc" }, { id: "asc" }], take: 100 }),
  ]);
  const preferences = buildPreferences(preferencesUser.interests, savedSignals, pastSignals);
  const eligibleWhere = { AND: [saveableEventsWhere(userId, now)], date: { gt: now }, cancelledAt: null, createdByUserId: { not: userId }, registrations: { none: { userId, status: "CONFIRMED" as const } } };
  const matchingEvents = preferences.size ? await prisma.event.findMany({
    where: { ...eligibleWhere, OR: [{ categoryId: { in: [...preferences.keys()] } }, { categories: { some: { id: { in: [...preferences.keys()] } } } }] },
    include: eventInclude,
    orderBy: [{ date: "asc" }, { id: "asc" }],
  }) : [];
  const recommendedEvents = rankRecommendations(matchingEvents, preferences).slice(0, DISCOVERY_LIMIT);
  const exploreEvents = await prisma.event.findMany({
    where: { ...eligibleWhere, id: { notIn: recommendedEvents.map(event => event.id) }, categoryId: { notIn: [...preferences.keys()] }, categories: { none: { id: { in: [...preferences.keys()] } } } },
    include: eventInclude, orderBy: [{ date: "asc" }, { id: "asc" }], take: DISCOVERY_LIMIT,
  });
  const savedWhere = { AND: [savedEventsWhere(userId, now), activeEventsWhere(now)] };
  const savedUpcomingEvents = await prisma.event.findMany({
    where: savedWhere,
    include: eventInclude,
    orderBy: [{ date: "asc" }, { id: "asc" }],
    take: UPCOMING_LIMIT + 1,
  });

  const myWhere = { createdByUserId: userId, AND: [activeEventsWhere(now)] };
  const myUpcomingEvents = await prisma.event.findMany({
    where: myWhere,
    include: eventInclude,
    orderBy: { date: "asc" },
    take: UPCOMING_LIMIT + 1,
  });

  const registeredWhere = {
    AND: [activeEventsWhere(now)],
    createdByUserId: { not: userId },
    registrations: { some: { userId, status: "CONFIRMED" as const } },
  };
  const registeredUpcomingEvents = await prisma.event.findMany({
    where: registeredWhere,
    include: eventInclude,
    orderBy: { date: "asc" },
    take: UPCOMING_LIMIT + 1,
  });

  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    select: { followingId: true },
  });
  const followingIds = following.map((f) => f.followingId);

  const followingWhere = {
    createdByUserId: { in: followingIds },
    AND: [activeEventsWhere(now)],
    registrations: { none: { userId } },
    OR: [
      { visibility: "PUBLIC" as const },
      { visibility: "FOLLOWERS_ONLY" as const },
      { visibility: "INVITE_ONLY" as const, invites: { some: { invitedUserId: userId } } },
    ],
  };
  const followingUpcomingEvents =
    followingIds.length === 0
      ? []
      : await prisma.event.findMany({
          where: followingWhere,
          include: eventInclude,
          orderBy: { date: "asc" },
          take: UPCOMING_LIMIT + 1,
        });

  const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const [attending, saved, savedThisWeek, organized, peopleGoing, followingEvents] = await Promise.all([
    prisma.event.count({ where: registeredWhere }),
    prisma.event.count({ where: savedWhere }),
    prisma.event.count({ where: { AND: [savedWhere, { date: { lte: weekAhead } }] } }),
    prisma.event.count({ where: myWhere }),
    prisma.registration.count({ where: { status: "CONFIRMED", userId: { not: userId }, event: myWhere } }),
    followingIds.length === 0 ? 0 : prisma.event.count({ where: followingWhere }),
  ]);

  const ratedEvents = await withEventRatings([
    ...myUpcomingEvents, ...registeredUpcomingEvents, ...followingUpcomingEvents, ...savedUpcomingEvents,
    ...recommendedEvents, ...exploreEvents,
  ]);
  const byId = new Map(ratedEvents.map(event => [event.id, event]));
  res.status(200).json({
    recommendedEvents: recommendedEvents.map(event => ({ ...byId.get(event.id), recommendationReason: event.recommendationReason })),
    exploreEvents: exploreEvents.map(event => byId.get(event.id)),
    stats: {
      attending,
      nextAttendingDate: registeredUpcomingEvents[0]?.date ?? null,
      saved,
      savedThisWeek,
      organized,
      peopleGoing,
      following: followingIds.length,
      followingEvents,
    },
    hasMore: {
      savedUpcomingEvents: savedUpcomingEvents.length > UPCOMING_LIMIT,
      myUpcomingEvents: myUpcomingEvents.length > UPCOMING_LIMIT,
      registeredUpcomingEvents: registeredUpcomingEvents.length > UPCOMING_LIMIT,
      followingUpcomingEvents: followingUpcomingEvents.length > UPCOMING_LIMIT,
    },
    myUpcomingEvents: myUpcomingEvents.slice(0, UPCOMING_LIMIT).map(event => byId.get(event.id)),
    savedUpcomingEvents: savedUpcomingEvents.slice(0, UPCOMING_LIMIT).map(event => byId.get(event.id)),
    registeredUpcomingEvents: registeredUpcomingEvents.slice(0, UPCOMING_LIMIT).map(event => byId.get(event.id)),
    followingUpcomingEvents: followingUpcomingEvents.slice(0, UPCOMING_LIMIT).map(event => byId.get(event.id)),
  });
}

export async function getMyLanding(req: Request, res: Response) {
  const userId = req.userId!;
  const now = new Date();
  res.setHeader("Cache-Control", "private, no-store");
  const activity = await prisma.event.findFirst({
    where: {
      AND: [activeEventsWhere(now)],
      OR: [
        { createdByUserId: userId },
        { registrations: { some: { userId, status: "CONFIRMED" } } },
        savedEventsWhere(userId, now),
      ],
    },
    select: { id: true },
  });
  res.status(200).json({ landing: activity ? "dashboard" : "events" });
}
