-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LedgerAccountType" AS ENUM ('CHECKING', 'SAVINGS', 'CREDIT', 'CASH', 'INVESTMENT');

-- CreateEnum
CREATE TYPE "LedgerFlow" AS ENUM ('INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "CareRole" AS ENUM ('PATIENT', 'PROVIDER', 'ADMIN');

-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('BOOKED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userAgent" TEXT,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "ContactMessage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "company" TEXT,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LedgerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "LedgerAccountType" NOT NULL,
    "openingBalance" DECIMAL(14,2) NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LedgerAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerCategory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "flow" "LedgerFlow" NOT NULL,
    "color" TEXT NOT NULL,

    CONSTRAINT "LedgerCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerTransaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "categoryId" TEXT,
    "flow" "LedgerFlow" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "occurredOn" DATE NOT NULL,
    "description" TEXT NOT NULL,
    "merchant" TEXT,
    "importBatch" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LedgerTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerBudget" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "month" DATE NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "LedgerBudget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareMember" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "CareRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareProvider" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "slotMinutes" INTEGER NOT NULL DEFAULT 30,

    CONSTRAINT "CareProvider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CarePatient" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "phone" TEXT,

    CONSTRAINT "CarePatient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareAvailability" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,

    CONSTRAINT "CareAvailability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareTimeOff" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "reason" TEXT,

    CONSTRAINT "CareTimeOff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareAppointment" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'BOOKED',
    "reason" TEXT NOT NULL,
    "cancelReason" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledByRole" "CareRole",
    "rescheduledFromId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareAppointment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareNotification" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "appointmentId" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "detail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerProfile_userId_key" ON "LedgerProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerAccount_userId_name_key" ON "LedgerAccount"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerCategory_userId_name_flow_key" ON "LedgerCategory"("userId", "name", "flow");

-- CreateIndex
CREATE INDEX "LedgerTransaction_userId_occurredOn_idx" ON "LedgerTransaction"("userId", "occurredOn");

-- CreateIndex
CREATE INDEX "LedgerTransaction_accountId_idx" ON "LedgerTransaction"("accountId");

-- CreateIndex
CREATE INDEX "LedgerTransaction_categoryId_idx" ON "LedgerTransaction"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerBudget_userId_categoryId_month_key" ON "LedgerBudget"("userId", "categoryId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "CareMember_userId_key" ON "CareMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CareProvider_memberId_key" ON "CareProvider"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "CarePatient_memberId_key" ON "CarePatient"("memberId");

-- CreateIndex
CREATE INDEX "CareAvailability_providerId_weekday_idx" ON "CareAvailability"("providerId", "weekday");

-- CreateIndex
CREATE INDEX "CareTimeOff_providerId_startsAt_idx" ON "CareTimeOff"("providerId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "CareAppointment_rescheduledFromId_key" ON "CareAppointment"("rescheduledFromId");

-- CreateIndex
CREATE INDEX "CareAppointment_providerId_startsAt_idx" ON "CareAppointment"("providerId", "startsAt");

-- CreateIndex
CREATE INDEX "CareAppointment_patientId_startsAt_idx" ON "CareAppointment"("patientId", "startsAt");

-- CreateIndex
CREATE INDEX "CareNotification_memberId_readAt_idx" ON "CareNotification"("memberId", "readAt");

-- CreateIndex
CREATE INDEX "CareAuditLog_createdAt_idx" ON "CareAuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerProfile" ADD CONSTRAINT "LedgerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerAccount" ADD CONSTRAINT "LedgerAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerCategory" ADD CONSTRAINT "LedgerCategory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerTransaction" ADD CONSTRAINT "LedgerTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerTransaction" ADD CONSTRAINT "LedgerTransaction_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "LedgerAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerTransaction" ADD CONSTRAINT "LedgerTransaction_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "LedgerCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerBudget" ADD CONSTRAINT "LedgerBudget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerBudget" ADD CONSTRAINT "LedgerBudget_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "LedgerCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareMember" ADD CONSTRAINT "CareMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareProvider" ADD CONSTRAINT "CareProvider_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "CareMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarePatient" ADD CONSTRAINT "CarePatient_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "CareMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareAvailability" ADD CONSTRAINT "CareAvailability_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "CareProvider"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareTimeOff" ADD CONSTRAINT "CareTimeOff_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "CareProvider"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareAppointment" ADD CONSTRAINT "CareAppointment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "CarePatient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareAppointment" ADD CONSTRAINT "CareAppointment_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "CareProvider"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareAppointment" ADD CONSTRAINT "CareAppointment_rescheduledFromId_fkey" FOREIGN KEY ("rescheduledFromId") REFERENCES "CareAppointment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareNotification" ADD CONSTRAINT "CareNotification_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "CareMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareAuditLog" ADD CONSTRAINT "CareAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "CareMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ───── Hand-written integrity constraints (not expressible in Prisma schema) ─────

-- CareFlow: a provider or a patient can never hold two BOOKED appointments starting at the same instant.
-- The service layer additionally checks interval overlap inside a SERIALIZABLE transaction.
CREATE UNIQUE INDEX "CareAppointment_provider_booked_slot_key" ON "CareAppointment"("providerId", "startsAt") WHERE "status" = 'BOOKED';
CREATE UNIQUE INDEX "CareAppointment_patient_booked_slot_key" ON "CareAppointment"("patientId", "startsAt") WHERE "status" = 'BOOKED';
ALTER TABLE "CareAppointment" ADD CONSTRAINT "CareAppointment_time_order_check" CHECK ("endsAt" > "startsAt");
ALTER TABLE "CareAvailability" ADD CONSTRAINT "CareAvailability_window_check" CHECK ("startMinute" >= 0 AND "endMinute" <= 1440 AND "endMinute" > "startMinute" AND "weekday" BETWEEN 0 AND 6);

-- Ledgerly: amounts are stored positive; direction lives in "flow".
ALTER TABLE "LedgerTransaction" ADD CONSTRAINT "LedgerTransaction_amount_positive_check" CHECK ("amount" > 0);
ALTER TABLE "LedgerBudget" ADD CONSTRAINT "LedgerBudget_amount_positive_check" CHECK ("amount" > 0);
