# tarakib-quran.js lists only part of its own analysis

`tarakib-quran.js` (the copy in the Dīwān data folder, 14 Dec 2026) records 2,571 constructions and says they occur 22,173 times in total. It lists the place of only 5,458 of those occurrences. The other 16,715 have a count and no location.

- Each construction carries at most six locations. 285 constructions occur more often than six times; the largest, «ف:ماضٍ», is counted 2,794 times and lists six.
- The listed locations come from 106 of the 114 sūrahs.
- The second table (`TJ`, root to constructions) says which constructions a root appears in, not where.

So anything in the app that opens a construction and shows "its verses" can show at most six, and nothing can go from a verse to its construction.

To fix: the script that builds this file must write every occurrence, not a sample, and the eight missing sūrahs need checking. I have not looked at how the app reads this file, so I can't say which screens are affected.
