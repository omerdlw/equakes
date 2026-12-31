package quake

import (
	"slices"
	"time"
)

// Merge folds the readings different sources give of one earthquake into a
// single record: the most preferred source leads and the rest sit in Also.
// Events keep the position of their leading reading.
func Merge(records []Earthquake) []Earthquake {
	byTime := make([]int, len(records))
	for i := range byTime {
		byTime[i] = i
	}
	slices.SortStableFunc(byTime, func(a, b int) int {
		return records[a].OccurredAt.Compare(records[b].OccurredAt.Time)
	})
	at := make([]int, len(records)) // index into records -> place in byTime
	for place, i := range byTime {
		at[i] = place
	}

	taken := make([]bool, len(records))
	also := make([][]Earthquake, len(records))
	lead := make([]bool, len(records))
	for _, source := range Sources {
		for i, r := range records {
			if r.Source != source || taken[i] {
				continue
			}
			taken[i], lead[i] = true, true
			best := map[Source]int{}
			consider := func(j int) bool {
				other := records[j]
				if other.OccurredAt.Sub(r.OccurredAt.Time).Abs() > sameEventGap {
					return false
				}
				if !taken[j] && SameEvent(r, other) {
					k, ok := best[other.Source]
					if !ok || gap(r, other) < gap(r, records[k]) {
						best[other.Source] = j
					}
				}
				return true
			}
			for p := at[i] - 1; p >= 0 && consider(byTime[p]); p-- {
			}
			for p := at[i] + 1; p < len(byTime) && consider(byTime[p]); p++ {
			}
			for _, other := range Sources {
				if j, ok := best[other]; ok {
					taken[j] = true
					also[i] = append(also[i], records[j])
				}
			}
		}
	}

	merged := make([]Earthquake, 0, len(records))
	for i, r := range records {
		if lead[i] {
			r.Also = also[i]
			merged = append(merged, r)
		}
	}
	return merged
}

func gap(a, b Earthquake) time.Duration { return a.OccurredAt.Sub(b.OccurredAt.Time).Abs() }
