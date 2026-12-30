import cron from 'node-cron';
import { query } from '../config/database';
import { sendTaskReminderEmail } from './reminderService';

interface OverdueTask {
  id: string;
  title: string;
  due_date: string;
  user_email: string;
  user_name: string;
  reminder_count: number;
  last_reminder_sent: string | null;
}

const getDaysOverdue = (dueDate: string): number => {
  const due = new Date(dueDate);
  const now = new Date();
  const diffTime = now.getTime() - due.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
};

const shouldSendReminder = (lastReminderSent: string | null): boolean => {
  if (!lastReminderSent) return true;

  const lastSent = new Date(lastReminderSent);
  const now = new Date();
  const hoursSinceLastReminder = (now.getTime() - lastSent.getTime()) / (1000 * 60 * 60);

  return hoursSinceLastReminder >= 24;
};

const processOverdueTaskReminders = async (): Promise<void> => {
  try {
    const overdueTasksResult = await query(`
      SELECT
        t.id,
        t.title,
        t.due_date,
        u.email as user_email,
        u.name as user_name,
        COALESCE(t.reminder_count, 0) as reminder_count,
        t.last_reminder_sent
      FROM tasks t
      JOIN users u ON t.user_id = u.id
      WHERE
        t.status != 'done'
        AND t.due_date < NOW()
        AND u.alerts_enabled = true
        AND COALESCE(t.reminder_count, 0) < 3
        AND (
          t.last_reminder_sent IS NULL
          OR t.last_reminder_sent < NOW() - INTERVAL '24 hours'
        )
      ORDER BY t.due_date ASC
    `);

    const overdueTasks: OverdueTask[] = overdueTasksResult.rows;
    if (overdueTasks.length === 0) return;

    let remindersSent = 0;

    for (const task of overdueTasks) {
      try {
        const daysOverdue = getDaysOverdue(task.due_date);
        if (daysOverdue < 1 || daysOverdue > 3) continue;
        if (!shouldSendReminder(task.last_reminder_sent)) continue;

        await sendTaskReminderEmail(
          task.user_email,
          task.user_name,
          task.title,
          daysOverdue
        );

        await query(
          `UPDATE tasks
           SET
             reminder_count = COALESCE(reminder_count, 0) + 1,
             last_reminder_sent = NOW()
           WHERE id = $1`,
          [task.id]
        );

        remindersSent++;
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Failed to send reminder for task "${task.title}":`, error);
      }
    }

    if (remindersSent > 0) {
      console.log(`Task reminders sent: ${remindersSent}`);
    }
  } catch (error) {
    console.error('Error processing overdue task reminders:', error);
  }
};

export const initializeTaskReminderScheduler = (): void => {
  cron.schedule('0 * * * *', async () => {
    await processOverdueTaskReminders();
  }, {
    timezone: 'UTC'
  });

  setTimeout(async () => {
    await processOverdueTaskReminders();
  }, 30000);
};
