-- Ready-made programs: Athletic build, 2 to 5 times a week, 12 weeks. Made with the program generator (strength-plan.ts, goal
-- 'athletic', full gym) and stored compactly: names, notes, the different lines, and per week the lines of every workout.
alter table public.plans drop constraint plans_goal_check;
alter table public.plans add constraint plans_goal_check check (goal = any (array['', 'strength', 'muscle', 'athletic', 'running', 'hyrox', 'fat_loss', 'core_mobility', 'team_sport', 'swimming', 'cycling', 'triathlon', 'speed', 'stretching', 'boxing', 'posture']));
do $mig$
declare
  names text[] := string_to_array('Opwarming 10 min;Dead bug;Box jumps;Back squat;Step-ups;Bench press;Pull-ups;Farmers carry;AMRAP 8 min: 10 kettlebell swings, 10 push-ups;Cooldown 5 min;Pallof press;Medicijnbal slam;Deadlift;Single-leg deadlift;Overhead press;Barbell row;Bear crawl;AMRAP 8 min: 200 m lopen, 10 kettlebell swings;Rustig fietsen of wandelen 13 min;Pogo jumps;Bird dog;Dumbbell push press;Mountain climbers;Rustig fietsen of wandelen 8 min;Rustig fietsen of wandelen 3 min;Hanging knee raises;Kettlebell swings;Rustig fietsen of wandelen 5 min;Goblet squat;Incline dumbbell press;One-arm dumbbell row;AMRAP 8 min: 8 burpees, 20 m farmers carry;Rustig fietsen of wandelen 11 min;Skater jumps;Plank;Roemeense deadlift;Bulgarian split squat;Face pull;Rustig fietsen of wandelen 4 min;Front squat;Walking lunges;Power clean;Rustig fietsen of wandelen 7 min;Zijplank', ';');
  notes text[] := string_to_array('Rustig opwarmen, daarna dynamische mobiliteit voor de spieren van vandaag.~Per kant.~Zo snel mogelijk, met een zachte landing of controle.~~Per been. Te zwaar of te licht? Kies een makkelijkere of moeilijkere versie.~Te zwaar of te licht? Kies een makkelijkere of moeilijkere versie.~Zoveel mogelijk rondes, in een tempo dat je kan volhouden.~Rustig uitstappen en de spieren van vandaag rekken.~Per been.~Praattempo: je kan nog volzinnen zeggen.~Per arm.~Per kant. Zo snel mogelijk, met een zachte landing of controle.', '~');
  its text := '0|||||600||||0 1||3|8|12||45|2/0/2||1 2||3|5|8||90|||2 3|A1|3|8|12||0|2/0/2|7|3 4|A2|3|8|12||60|4/2/1|7|4 5||2|8|12||60|2/0/2|7|3 6||2|8|12||60|2/0/2|7|5 7||2|||30|60|||3 8|||||480||||6 9|||||300||||7 10||3|8|12||45|2/0/2||1 11||3|5|8||90|||2 12|A1|3|8|12||0|2/0/2|7|3 13|A2|3|8|12||60|4/2/1|7|8 14||2|8|12||60|2/0/2|7|3 15||2|8|12||60|2/0/2|7|3 16||2|||30|60|||3 17|||||480||||6 3|A1|3|8|12||0|2/0/2|7.5|3 4|A2|3|8|12||60|4/2/1|7.5|4 5||2|8|12||60|2/0/2|7.5|3 6||2|8|12||60|2/0/2|7.5|5 12|A1|3|8|12||0|2/0/2|7.5|3 13|A2|3|8|12||60|4/2/1|7.5|8 14||2|8|12||60|2/0/2|7.5|3 15||2|8|12||60|2/0/2|7.5|3 3|A1|3|8|12||0|2/0/2|8|3 4|A2|3|8|12||60|4/2/1|8|4 5||2|8|12||60|2/0/2|8|3 6||2|8|12||60|2/0/2|8|5 12|A1|3|8|12||0|2/0/2|8|3 13|A2|3|8|12||60|4/2/1|8|8 14||2|8|12||60|2/0/2|8|3 15||2|8|12||60|2/0/2|8|3 1||2|8|12||45|2/0/2||1 3|A1|2|8|12||0|2/0/2|5.5|3 4|A2|2|8|12||60|4/2/1|5.5|4 5||2|8|12||60|2/0/2|5.5|3 6||2|8|12||60|2/0/2|5.5|5 18|||||780||||9 10||2|8|12||45|2/0/2||1 12|A1|2|8|12||0|2/0/2|5.5|3 13|A2|2|8|12||60|4/2/1|5.5|8 14||2|8|12||60|2/0/2|5.5|3 15||2|8|12||60|2/0/2|5.5|3 19||3|5|8||90|||2 3||3|8|10||60|2/0/2|7.5|3 5||3|8|10||60|2/0/2|7.5|3 6||3|8|10||60|2/0/2|7.5|5 7||3|||40|60|||3 20||3|8|12||45|2/0/2||1 21||3|5|8||90|||2 12||3|8|10||60|2/0/2|7.5|3 14||3|8|10||60|2/0/2|7.5|3 15||3|8|10||60|2/0/2|7.5|3 22||3|||40|60|||3 3||4|8|10||60|2/0/2|8|3 5||4|8|10||60|2/0/2|8|3 6||3|8|10||60|2/0/2|8|5 12||4|8|10||60|2/0/2|8|3 14||4|8|10||60|2/0/2|8|3 15||3|8|10||60|2/0/2|8|3 3||4|8|10||60|2/0/2|8.5|3 5||4|8|10||60|2/0/2|8.5|3 6||3|8|10||60|2/0/2|8.5|5 12||4|8|10||60|2/0/2|8.5|3 14||4|8|10||60|2/0/2|8.5|3 15||3|8|10||60|2/0/2|8.5|3 3||3|8|10||60|2/0/2|6|3 5||3|8|10||60|2/0/2|6|3 6||3|8|10||60|2/0/2|6|5 23|||||480||||9 12||3|8|10||60|2/0/2|6|3 14||3|8|10||60|2/0/2|6|3 15||3|8|10||60|2/0/2|6|3 3|A1|3|3|5||0|X/X/X|8|3 2|A2|3|8|10||90|||2 5||3|3|5||90|X/X/X|8|3 6||3|6|8||90|2/0/2|8|5 7||3|||50|60|||3 24|||||180||||9 25||3|8|12||45|2/0/2||3 12|A1|3|3|5||0|X/X/X|8|3 26|A2|3|8|10||90|||2 14||3|3|5||90|X/X/X|8|3 15||3|6|8||90|2/0/2|8|3 16||3|||50|60|||3 27|||||300||||9 3|A1|4|3|5||0|X/X/X|8.5|3 2|A2|4|8|10||90|||2 5||4|3|5||90|X/X/X|8.5|3 6||3|6|8||90|2/0/2|8.5|5 12|A1|4|3|5||0|X/X/X|8.5|3 26|A2|4|8|10||90|||2 14||4|3|5||90|X/X/X|8.5|3 15||3|6|8||90|2/0/2|8.5|3 3|A1|4|3|5||0|X/X/X|9|3 5||4|3|5||90|X/X/X|9|3 6||3|6|8||90|2/0/2|9|5 12|A1|4|3|5||0|X/X/X|9|3 14||4|3|5||90|X/X/X|9|3 15||3|6|8||90|2/0/2|9|3 28|A1|3|8|12||0|2/0/2|7|3 29||2|8|12||60|2/0/2|7|3 30||2|8|12||60|2/0/2|7|10 31|||||480||||6 28|A1|3|8|12||0|2/0/2|7.5|3 29||2|8|12||60|2/0/2|7.5|3 30||2|8|12||60|2/0/2|7.5|10 28|A1|3|8|12||0|2/0/2|8|3 29||2|8|12||60|2/0/2|8|3 30||2|8|12||60|2/0/2|8|10 20||2|8|12||45|2/0/2||1 28|A1|2|8|12||0|2/0/2|5.5|3 29||2|8|12||60|2/0/2|5.5|3 30||2|8|12||60|2/0/2|5.5|10 32|||||660||||9 33||3|5|8||90|||11 28||3|8|10||60|2/0/2|7.5|3 29||3|8|10||60|2/0/2|7.5|3 30||3|8|10||60|2/0/2|7.5|10 28||4|8|10||60|2/0/2|8|3 29||4|8|10||60|2/0/2|8|3 30||3|8|10||60|2/0/2|8|10 28||4|8|10||60|2/0/2|8.5|3 29||4|8|10||60|2/0/2|8.5|3 30||3|8|10||60|2/0/2|8.5|10 28||3|8|10||60|2/0/2|6|3 29||3|8|10||60|2/0/2|6|3 30||3|8|10||60|2/0/2|6|10 34||3|||50|45|||3 28|A1|3|6|8||0|2/0/2|8|3 29||3|6|8||90|2/0/2|8|3 30||3|6|8||90|2/0/2|8|10 28|A1|4|6|8||0|2/0/2|8.5|3 29||3|6|8||90|2/0/2|8.5|3 30||3|6|8||90|2/0/2|8.5|10 28|A1|4|6|8||0|2/0/2|9|3 29||3|6|8||90|2/0/2|9|3 30||3|6|8||90|2/0/2|9|10 35||3|8|10||60|2/0/2|7.5|3 36||3|8|10||60|2/0/2|7.5|8 7||3|||30|60|||3 16||3|||30|60|||3 37||3|10|12||60|2/0/2|7.5|3 38|||||240||||9 39||3|8|10||60|2/0/2|7.5|3 40||3|8|10||60|2/0/2|7.5|8 41||3|5|8||90|||2 42|||||420||||9 35||4|8|10||60|2/0/2|8|3 36||3|8|10||60|2/0/2|8|8 6||4|8|10||60|2/0/2|8|5 37||3|10|12||60|2/0/2|8|3 39||4|8|10||60|2/0/2|8|3 40||3|8|10||60|2/0/2|8|8 15||4|8|10||60|2/0/2|8|3 35||4|8|10||60|2/0/2|8.5|3 36||3|8|10||60|2/0/2|8.5|8 6||4|8|10||60|2/0/2|8.5|5 39||4|8|10||60|2/0/2|8.5|3 40||3|8|10||60|2/0/2|8.5|8 15||4|8|10||60|2/0/2|8.5|3 35||3|8|10||60|2/0/2|6|3 36||3|8|10||60|2/0/2|6|8 37||3|10|12||60|2/0/2|6|3 39||3|8|10||60|2/0/2|6|3 40||3|8|10||60|2/0/2|6|8 3||3|3|5||180|X/X/X|8|3 35||2|6|8||90|2/0/2|8|3 36||2|6|8||90|2/0/2|8|8 7||2|||40|90|||3 5||3|3|5||180|X/X/X|8|3 6||3|3|5||180|X/X/X|8|5 14||3|6|8||90|2/0/2|8|3 22||3|||40|90|||3 12||2|3|5||180|X/X/X|8|3 39||2|3|5||180|X/X/X|8|3 40||2|6|8||90|2/0/2|8|8 34||3|||40|45|||3 14||3|3|5||180|X/X/X|8|3 15||3|3|5||180|X/X/X|8|3 3||3|3|5||180|X/X/X|8.5|3 35||2|6|8||90|2/0/2|8.5|3 36||2|6|8||90|2/0/2|8.5|8 5||4|3|5||180|X/X/X|8.5|3 6||3|3|5||180|X/X/X|8.5|5 14||2|6|8||90|2/0/2|8.5|3 22||2|||40|90|||3 25||2|8|12||45|2/0/2||3 33||2|5|8||90|||11 12||3|3|5||180|X/X/X|8.5|3 39||3|3|5||180|X/X/X|8.5|3 40||2|6|8||90|2/0/2|8.5|8 14||4|3|5||180|X/X/X|8.5|3 15||4|3|5||180|X/X/X|8.5|3 29||2|6|8||90|2/0/2|8.5|3 3||3|3|5||180|X/X/X|9|3 35||2|6|8||90|2/0/2|9|3 36||2|6|8||90|2/0/2|9|8 5||4|3|5||180|X/X/X|9|3 6||3|3|5||180|X/X/X|9|5 14||2|6|8||90|2/0/2|9|3 12||3|3|5||180|X/X/X|9|3 39||3|3|5||180|X/X/X|9|3 40||2|6|8||90|2/0/2|9|8 14||4|3|5||180|X/X/X|9|3 15||4|3|5||180|X/X/X|9|3 29||2|6|8||90|2/0/2|9|3 3||3|3|5||180|X/X/X|6.5|3 35||2|6|8||90|2/0/2|6.5|3 36||2|6|8||90|2/0/2|6.5|8 5||3|3|5||180|X/X/X|6.5|3 6||3|3|5||180|X/X/X|6.5|5 14||3|6|8||90|2/0/2|6.5|3 12||2|3|5||180|X/X/X|6.5|3 39||2|3|5||180|X/X/X|6.5|3 40||2|6|8||90|2/0/2|6.5|8 14||3|3|5||180|X/X/X|6.5|3 15||3|3|5||180|X/X/X|6.5|3 29||3|6|8||90|2/0/2|6.5|3 35||3|6|8||90|2/0/2|8|3 36||3|6|8||90|2/0/2|8|8 5|A1|3|3|5||0|X/X/X|8|3 11|A2|3|8|10||90|||2 6||3|3|5||90|X/X/X|8|5 37||3|8|10||60|2/0/2|8|3 39||3|3|5||90|X/X/X|8|3 40||3|6|8||90|2/0/2|8|8 43||3|||50|45|||1 14|A1|3|3|5||0|X/X/X|8|3 15||3|3|5||90|X/X/X|8|3 35||3|6|8||90|2/0/2|8.5|3 36||3|6|8||90|2/0/2|8.5|8 5|A1|4|3|5||0|X/X/X|8.5|3 11|A2|4|8|10||90|||2 6||4|3|5||90|X/X/X|8.5|5 14||3|6|8||90|2/0/2|8.5|3 39||4|3|5||90|X/X/X|8.5|3 40||3|6|8||90|2/0/2|8.5|8 14|A1|4|3|5||0|X/X/X|8.5|3 15||4|3|5||90|X/X/X|8.5|3 35||3|6|8||90|2/0/2|9|3 36||3|6|8||90|2/0/2|9|8 5|A1|4|3|5||0|X/X/X|9|3 6||4|3|5||90|X/X/X|9|5 14||3|6|8||90|2/0/2|9|3 39||4|3|5||90|X/X/X|9|3 40||3|6|8||90|2/0/2|9|8 14|A1|4|3|5||0|X/X/X|9|3 15||4|3|5||90|X/X/X|9|3 34||3|||30|45|||3 43||3|||40|45|||1 26||3|5|8||90|||2 39||3|3|5||180|X/X/X|8|3 29||2|6|8||90|2/0/2|8|3 30||2|6|8||90|2/0/2|8|10 30||2|6|8||90|2/0/2|8.5|10 30||2|6|8||90|2/0/2|9|10 39||3|3|5||180|X/X/X|6.5|3 29||2|6|8||90|2/0/2|6.5|3 30||2|6|8||90|2/0/2|6.5|10 39|A1|3|3|5||0|X/X/X|8|3 39|A1|4|3|5||0|X/X/X|8.5|3 39|A1|4|3|5||0|X/X/X|9|3';
  prog text := $p$20/1A00010203040506070809/4B000a0b0c0d0e0f0g0h09
20/1A0001020i0j0k0l070809/4B000a0b0m0n0o0p0g0h09
20/1A0001020q0r0s0t070809/4B000a0b0u0v0w0x0g0h09
21/1A000y020z101112071309/4B00140b151617180g1309
30/1A000a191a1b1c1d0809/4B001e1f1g1h1i1j0h09
30/1A000a191k1l1m1d0809/4B001e1f1n1o1p1j0h09
30/1A000a191q1r1s1d0809/4B001e1f1t1u1v1j0h09
31/1A000a191w1x1y1d1z09/4B001e1f2021221j1z09
50/1A001e2324252627082809/4B00292a2b2c2d2e0h2f09
50/1A001e2g2h2i2j270809/4B00292k2l2m2n2e0h09
50/1A001e2o2h2p2q270809/4B00292r2l2s2t2e0h09
50/1A001e2o2h2p2q270809/4B00292r2l2s2t2e0h09

20/1A00010203040506070809/3B000a0b0c0d0e0f0g0h09/5C001e192u042v2w072x09
20/1A0001020i0j0k0l070809/3B000a0b0m0n0o0p0g0h09/5C001e192y0j2z30072x09
20/1A0001020q0r0s0t070809/3B000a0b0u0v0w0x0g0h09/5C001e19310r3233072x09
21/1A000y020z101112071309/3B00140b151617180g1309/5C00341935103637073809
30/1A000a191a1b1c1d0809/3B001e1f1g1h1i1j0h09/5C0029393a3b3c1d2x09
30/1A000a191k1l1m1d0809/3B001e1f1n1o1p1j0h09/5C0029393d3e3f1d2x09
30/1A000a191q1r1s1d0809/3B001e1f1t1u1v1j0h09/5C0029393g3h3i1d2x09
31/1A000a191w1x1y1d1z09/3B001e1f2021221j1z09/5C0029393j3k3l1d1z09
50/1A001e2324252627082809/3B00292a2b2c2d2e0h2f09/5C003m3n243o3p272x09
50/1A001e2g2h2i2j270809/3B00292k2l2m2n2e0h09/5C003m3q2h3r3s272x09
50/1A001e2o2h2p2q270809/3B00292r2l2s2t2e0h09/5C003m3t2h3u3v272x09
50/1A001e2o2h2p2q270809/3B00292r2l2s2t2e0h09/5C003m3t2h3u3v272x09

30/1D0001021a3w3x3y0809/2F000a0b1b1c1h3z404109/4E001e191g42433y2x09/5G0029441h1i3b3z1c4509
30/1D0001021k46473y0809/2F000a0b1l481o3z4909/4E001e191n4a4b3y2x09/5G0029441o4c3e3z4809
30/1D0001021q4d4e3y0809/2F000a0b1r4f1u3z4909/4E001e191t4g4h3y2x09/5G0029441u4i3h3z4f09
31/1D0001021w4j4k3y1z09/2F000a0b1x1y213z4l4109/4E001e19204m4n3y1z09/5G00294421223k3z1y4509
40/1D000a194o4p4q4r0809/2F001e444s4t4u4v09/4E0029394w4x4y4r2x09/5G004z1f50513o4v09
40/1D000a195253544r0809/2F001e445556575809/4E00595a5b5c5d4r2x09/5G004z1f5e5f5g5809
40/1D000a195h5i5j4r0809/2F001e445k5l5m5809/4E00595a5n5o5p4r2x09/5G004z1f5q5r5s5809
41/1D000a195t5u5v4r1z09/2F001e445w5x5y4v09/4E0029395z60614r1z09/5G004z1f6263644v09
50/1D001e23246566270809/2F00296768694u2e6a1z09/4E003m2a2b6b6c272x2809/5G006d6e686f3o2e264109
50/1D001e2g2h6g6h270809/2F00296i6j6k6l2e6a4109/4E003m2k2l6m6n272x09/5G006d6o6j6p3r2e2j09
50/1D001e2o2h6q6r270809/2F00296s6j6t6u2e6a4109/4E003m2r2l6v6w272x09/5G006d6x6j6y3u2e2q09
50/1D001e2o2h6q6r270809/2F00296s6j6t6u2e6a4109/4E003m2r2l6v6w272x09/5G006d6x6j6y3u2e2q09

30/1D0001021a3w3x3y0809/2F000a0b1b1c1h3z404109/3E001e191g42433y2x09/5G0029441h1i3b3z1c4509/6C006z39423b3c3y0h09
30/1D0001021k46473y0809/2F000a0b1l481o3z4909/3E001e191n4a4b3y2x09/5G0029441o4c3e3z4809/6C006z394a3e3f3y0h09
30/1D0001021q4d4e3y0809/2F000a0b1r4f1u3z4909/3E001e191t4g4h3y2x09/5G0029441u4i3h3z4f09/6C006z394g3h3i3y0h09
31/1D0001021w4j4k3y1z09/2F000a0b1x1y213z4l4109/3E001e19204m4n3y1z09/5G00294421223k3z1y4509/6C006z394m3k3l3y1z09
40/1D000a194o4p4q4r0809/2F001e444s4t4u4v09/3E0029394w4x4y4r2x09/5G004z1f50513o4v09/6C0070717273744r0h09
40/1D000a195253544r0809/2F001e445556575809/3E00595a5b5c5d4r2x09/5G004z1f5e5f5g5809/6C0070715c5g754r0h09
40/1D000a195h5i5j4r0809/2F001e445k5l5m5809/3E00595a5n5o5p4r2x09/5G004z1f5q5r5s5809/6C0070715o5s764r0h09
41/1D000a195t5u5v4r1z09/2F001e445w5x5y4v09/3E0029395z60614r1z09/5G004z1f6263644v09/6C0070717778794r1z09
50/1D001e23246566270809/2F00296768694u2e6a1z09/3E003m2a2b6b6c272x2809/5G006d6e686f3o2e264109/6C00017a243o3p270h09
50/1D001e2g2h6g6h270809/2F00296i6j6k6l2e6a4109/3E003m2k2l6m6n272x09/5G006d6o6j6p3r2e2j09/6C00017b2h3r3s270h09
50/1D001e2o2h6q6r270809/2F00296s6j6t6u2e6a4109/3E003m2r2l6v6w272x09/5G006d6x6j6y3u2e2q09/6C00017c2h3u3v270h09
50/1D001e2o2h6q6r270809/2F00296s6j6t6u2e6a4109/3E003m2r2l6v6w272x09/5G006d6x6j6y3u2e2q09/6C00017c2h3u3v270h09$p$;
  a text := '0123456789abcdefghijklmnopqrstuvwxyz'; l text[]; f text[]; own uuid; pl uuid; pw uuid; v text; w text; s text; c text; nv int := 0; nw int; ns int; k int; n int; ph text;
begin
  if md5(its) <> 'd6181365206b9941a5d20e3ca48ae9d6' or md5(prog) <> '5c82344c4ff97b6e7c931af2f9d0b69f' then raise exception 'content damaged'; end if;
  select owner_id into own from public.plans where is_public and title = 'Powerbuilding (4× per week)';
  if own is null then raise notice 'no catalogue here'; return; end if;
  l := string_to_array(its, ' ');
  foreach v in array string_to_array(prog, E'\n\n') loop
    nv := nv + 1; n := nv + 1;
    ph := case when n < 4 then 'week 1–4 fase 2 (kracht-uithouding), week 5–8 fase 3 (hypertrofie), week 9–12 fase 5 (explosieve kracht)' else 'week 1–4 fase 3 (hypertrofie), week 5–8 fase 4 (maximale kracht), week 9–12 fase 5 (explosieve kracht)' end;
    insert into public.plans (owner_id, title, description, goal, kind, level, duration_weeks, sessions_per_week, is_public)
    values (own, 'Athletic build (' || n || '× per week)', 'Gespierd, explosief en fit, zoals een atleet. Elke training gaat van snel naar sterk: eerst een sprong of worp, dan zware basisoefeningen en werk op één been, daarna dragen of kruipen en een stuk conditie. Zonder krachttoestellen. 12 weken, ' || n || ' trainingen.'
      || E'\n\nOpbouw in fases (OPT-model): ' || ph || '. Elke fase duurt 4 weken; de laatste week van een fase is lichter als er nog een fase volgt.', 'athletic', 'strength', (array[2, 3, 4, 4])[nv], 12, n, true) returning id into pl;
    nw := 0;
    foreach w in array string_to_array(v, E'\n') loop
      nw := nw + 1; ns := 0;
      foreach s in array (string_to_array(w, '/'))[2:] loop
        insert into public.plan_workouts (owner_id, plan_id, title, kind, week, day, position, est_minutes, notes, phase)
        values (own, pl, (array['Full body A', 'Full body B', 'Full body C', 'Onderlichaam A', 'Onderlichaam B', 'Bovenlichaam A', 'Bovenlichaam B'])[strpos('ABCDEFG', substr(s, 2, 1))], 'strength', nw, left(s, 1)::int, ns, 60,
                case when substr(w, 2, 1) = '1' then 'Lichtere week.' else '' end, left(w, 1)::smallint) returning id into pw;
        ns := ns + 1;
        for k in 0 .. (length(s) - 2) / 2 - 1 loop
          c := substr(s, 3 + 2 * k, 2);
          f := string_to_array(l[(strpos(a, left(c, 1)) - 1) * 36 + strpos(a, right(c, 1))], '|');
          insert into public.plan_items (plan_workout_id, position, exercise_name, group_label, sets, reps_min, reps_max, duration_s, rest_s, tempo, rpe, notes)
          values (pw, k, names[f[1]::int + 1], nullif(f[2], ''), nullif(f[3], '')::int, nullif(f[4], '')::int, nullif(f[5], '')::int, nullif(f[6], '')::int, nullif(f[7], '')::int, nullif(f[8], ''), nullif(f[9], '')::numeric, notes[f[10]::int + 1]);
        end loop;
      end loop;
    end loop;
  end loop;
end $mig$;
