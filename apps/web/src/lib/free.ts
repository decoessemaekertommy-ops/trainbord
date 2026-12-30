// During the test every week of every program is open for everybody. The database decides (private.open_for_all, the same
// date); this is only for what the pages say about it. After it week 1 is free, as before.
export const allFree = () => Date.now() < Date.parse('2027-03-01T00:00:00+01:00');
