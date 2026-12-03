-- class messages (bookings, waitlist places) should not wait an hour: run the reminders every 5 minutes.
-- due_reminders() still sends each daily reminder once (reminder_log), so the extra runs only push new messages.
select cron.alter_job((select jobid from cron.job where jobname = 'trainbord-reminders'), schedule := '*/5 * * * *');
