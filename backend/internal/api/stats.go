package api

import (
	"cmp"
	"slices"
)

// Tier matches the frontend's magnitude tiers.
func Tier(magnitude float64) string {
	switch {
	case magnitude >= 5:
		return "strong"
	case magnitude >= 4:
		return "moderate"
	case magnitude >= 3:
		return "light"
	}
	return "minor"
}

// Top returns the busiest provinces.
func Top(all map[string]*count, n int) []count {
	out := make([]count, 0, len(all))
	for _, c := range all {
		out = append(out, *c)
	}
	slices.SortFunc(out, func(a, b count) int {
		return cmp.Or(cmp.Compare(b.Count, a.Count), cmp.Compare(a.Province, b.Province))
	})
	return out[:min(n, len(out))]
}
