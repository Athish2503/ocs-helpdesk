-- AlterTable
ALTER TABLE "tickets" ADD COLUMN     "accumulated_work_time" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
ADD COLUMN     "work_timer_started_at" TIMESTAMP(3);
