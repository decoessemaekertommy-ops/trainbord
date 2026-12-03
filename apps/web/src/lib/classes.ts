// Group classes (group training, spinning, Swiss Jump) that a coach publishes and their athletes book.

/** Messages from book_class / cancel_booking / join_waitlist in plain words. */
export function bookingError(m: string) {
  if (m.includes('not_full')) return 'There is a free place: book it directly.';
  if (m.includes('full')) return 'This class is full. Join the waitlist to get the next free place.';
  if (m.includes('already_booked')) return 'You already booked this class.';
  if (m.includes('started')) return 'This class has already started.';
  if (m.includes('not_booked')) return 'There is no booking to cancel.';
  return 'That did not work. Check your connection and try again.';
}
