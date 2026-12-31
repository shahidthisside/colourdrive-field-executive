'use strict';

const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { EXECUTIVES, CUSTOMERS } = require('../data/seed-data');

const pad = (n) => String(n).padStart(2, '0');

// The app has always received scheduledAt as a local "YYYY-MM-DDTHH:mm:ss" string.
// Keeping that shape means the Android client needs no changes at all.
function localDateTime(date) {
  if (!date) return null;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function iso(date) {
  return date ? date.toISOString() : null;
}

function customerView(customer) {
  if (!customer) return null;
  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    address: customer.address,
    area: customer.area,
    city: customer.city,
    propertyType: customer.propertyType,
    requirement: customer.requirement,
    estimatedSqft: customer.estimatedSqft,
    quoteAmount: customer.quoteAmount,
    status: customer.status,
    priority: customer.priority,
    assignedTo: customer.assignedTo,
    scheduledAt: localDateTime(customer.scheduledAt),
    notes: customer.notes,
    lastVisitAt: iso(customer.lastVisitAt),
    createdAt: iso(customer.createdAt),
  };
}

function visitView(visit) {
  return {
    id: visit.id,
    customerId: visit.customerId,
    executiveId: visit.executiveId,
    outcome: visit.outcome,
    notes: visit.notes,
    durationMinutes: visit.durationMinutes,
    latitude: visit.latitude ?? null,
    longitude: visit.longitude ?? null,
    locationAccuracy: visit.locationAccuracy ?? null,
    checkedInAt: iso(visit.checkedInAt),
  };
}

function dayRange(dateStr) {
  const base = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function scheduledDate(value) {
  // Seed values look like "TODAY_10:30" / "TOMORROW_09:00" / "YESTERDAY_11:00".
  const [day, time] = value.split('_');
  const offset = day === 'TODAY' ? 0 : day === 'TOMORROW' ? 1 : -1;
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function seedVisits() {
  // Same three visits the in-memory seed ships with, so both stores behave alike.
  const at = (dayOffset, hours, minutes) => {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    date.setHours(hours, minutes, 0, 0);
    return date;
  };

  return [
    {
      id: 'visit-1',
      customerId: 'cust-3',
      executiveId: 'exec-1',
      outcome: 'quote_shared',
      notes: 'Measured the kitchen. Shared a 14,500 quote for 18 shutter fronts.',
      durationMinutes: 35,
      checkedInAt: at(0, 9, 15),
    },
    {
      id: 'visit-2',
      customerId: 'cust-12',
      executiveId: 'exec-1',
      outcome: 'converted',
      notes: 'Advance received, crew slot booked for next Monday.',
      durationMinutes: 50,
      checkedInAt: at(-1, 11, 5),
    },
    {
      id: 'visit-3',
      customerId: 'cust-6',
      executiveId: 'exec-1',
      outcome: 'converted',
      notes: 'Owner agreed to the 31,500 package. Advance to be collected this week.',
      durationMinutes: 40,
      checkedInAt: at(0, 16, 50),
    },
  ];
}

function createPrismaRepository() {
  const prisma = new PrismaClient();

  async function executiveByEmail(email) {
    return prisma.executive.findUnique({ where: { email: String(email).toLowerCase() } });
  }

  async function executiveById(id) {
    return prisma.executive.findUnique({ where: { id } });
  }

  async function dashboard(executiveId) {
    const { start, end } = dayRange();

    const [mine, todaysVisits, visitsToday, recent] = await Promise.all([
      prisma.customer.findMany({ where: { assignedTo: executiveId } }),
      prisma.customer.findMany({
        where: { assignedTo: executiveId, scheduledAt: { gte: start, lt: end } },
        orderBy: { scheduledAt: 'asc' },
      }),
      prisma.visit.findMany({
        where: { executiveId, checkedInAt: { gte: start, lt: end } },
      }),
      prisma.visit.findMany({
        where: { executiveId },
        orderBy: { checkedInAt: 'desc' },
        take: 5,
        include: { customer: true },
      }),
    ]);

    const stats = {
      scheduledToday: todaysVisits.length,
      completedToday: todaysVisits.filter((customer) => customer.status !== 'pending').length,
      pendingToday: todaysVisits.filter((customer) => customer.status === 'pending').length,
      totalCustomers: mine.length,
      converted: mine.filter((customer) => customer.status === 'converted').length,
      quotesSharedToday: visitsToday.filter((visit) => visit.outcome === 'quote_shared').length,
    };

    return {
      date: todayString(),
      stats,
      todaysVisits: todaysVisits.map((customer) => ({
        id: customer.id,
        name: customer.name,
        area: customer.area,
        requirement: customer.requirement,
        status: customer.status,
        priority: customer.priority,
        scheduledAt: localDateTime(customer.scheduledAt),
        quoteAmount: customer.quoteAmount,
      })),
      recentVisits: recent.map((visit) => ({
        ...visitView(visit),
        customerName: visit.customer ? visit.customer.name : 'Unknown customer',
        customerArea: visit.customer ? visit.customer.area : '',
        requirement: visit.customer ? visit.customer.requirement : '',
      })),
    };
  }

  async function customerList(executiveId, { q, status, limit, offset }) {
    const where = { assignedTo: executiveId };
    if (status && status !== 'all') where.status = status;
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { area: { contains: q } },
        { requirement: { contains: q } },
        { phone: { contains: q } },
        { address: { contains: q } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({ where, orderBy: { name: 'asc' }, skip: offset, take: limit }),
    ]);

    return { total, items: items.map(customerView) };
  }

  async function customerById(id) {
    return customerView(await prisma.customer.findUnique({ where: { id } }));
  }

  async function visitsByCustomer(customerId) {
    const visits = await prisma.visit.findMany({
      where: { customerId },
      orderBy: { checkedInAt: 'desc' },
    });
    return visits.map(visitView);
  }

  async function createVisit({ customerId, executiveId, outcome, notes, durationMinutes, latitude, longitude, locationAccuracy }) {
    const statusByOutcome = {
      quote_shared: 'visited',
      follow_up: 'follow_up',
      not_interested: 'visited',
      converted: 'converted',
    };
    const checkedInAt = new Date();
    const id = `visit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    const [visit, customer] = await prisma.$transaction([
      prisma.visit.create({
        data: {
          id,
          customerId,
          executiveId,
          outcome,
          notes,
          durationMinutes,
          latitude: latitude ?? null,
          longitude: longitude ?? null,
          locationAccuracy: locationAccuracy ?? null,
          checkedInAt,
        },
      }),
      prisma.customer.update({
        where: { id: customerId },
        data: { status: statusByOutcome[outcome], lastVisitAt: checkedInAt },
      }),
    ]);

    return { visit: visitView(visit), customer: customerView(customer) };
  }

  async function visitsByDate(executiveId, date) {
    const { start, end } = dayRange(date);
    const visits = await prisma.visit.findMany({
      where: { executiveId, checkedInAt: { gte: start, lt: end } },
      orderBy: { checkedInAt: 'desc' },
      include: { customer: true },
    });
    return visits.map((visit) => ({
      ...visitView(visit),
      customerName: visit.customer ? visit.customer.name : 'Unknown customer',
      customerArea: visit.customer ? visit.customer.area : '',
    }));
  }

  async function reset() {
    const executives = EXECUTIVES.map((exec) => ({
      id: exec.id,
      name: exec.name,
      email: exec.email.toLowerCase(),
      passwordHash: bcrypt.hashSync(exec.password, 10),
      phone: exec.phone,
      employeeCode: exec.employeeCode,
      region: exec.region,
      joinedOn: exec.joinedOn,
    }));

    const customers = CUSTOMERS.map((customer) => ({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      area: customer.area,
      city: customer.city,
      propertyType: customer.propertyType,
      requirement: customer.requirement,
      estimatedSqft: customer.estimatedSqft,
      quoteAmount: customer.quoteAmount,
      status: customer.status,
      priority: customer.priority,
      assignedTo: customer.assignedTo,
      scheduledAt: scheduledDate(customer.scheduledAt),
      notes: customer.notes,
      lastVisitAt: null,
    }));

    const visits = seedVisits();

    await prisma.visit.deleteMany({});
    await prisma.customer.deleteMany({});
    await prisma.executive.deleteMany({});
    await prisma.executive.createMany({ data: executives });
    await prisma.customer.createMany({ data: customers });
    await prisma.visit.createMany({ data: visits });

    return { customers: customers.length, visits: visits.length };
  }

  return {
    kind: 'prisma',
    prisma,
    publicExecutive(exec) {
      if (!exec) return null;
      const { passwordHash, ...rest } = exec;
      return rest;
    },
    executiveByEmail,
    executiveById,
    dashboard,
    customerList,
    customerById,
    visitsByCustomer,
    createVisit,
    visitsByDate,
    reset,
  };
}

module.exports = { createPrismaRepository };
