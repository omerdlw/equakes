package quake

import (
	"math"
	"strings"
)

// Province capitals, in the same order as Provinces.
var centers = [...][2]float64{
	{37.00, 35.32}, {37.76, 38.28}, {38.76, 30.54}, {39.72, 43.05}, {40.65, 35.83}, {39.93, 32.86},
	{36.89, 30.71}, {41.18, 41.82}, {37.85, 27.84}, {39.65, 27.88}, {40.14, 29.98}, {38.89, 40.50},
	{38.40, 42.11}, {40.74, 31.61}, {37.72, 30.29}, {40.19, 29.06}, {40.15, 26.41}, {40.60, 33.61},
	{40.55, 34.95}, {37.77, 29.09}, {37.91, 40.24}, {41.68, 26.56}, {38.68, 39.22}, {39.75, 39.49},
	{39.90, 41.27}, {39.78, 30.52}, {37.06, 37.38}, {40.91, 38.39}, {40.46, 39.48}, {37.58, 43.74},
	{36.20, 36.16}, {37.76, 30.55}, {36.80, 34.64}, {41.01, 28.98}, {38.42, 27.14}, {40.60, 43.10},
	{41.39, 33.78}, {38.73, 35.49}, {41.74, 27.22}, {39.15, 34.16}, {40.77, 29.92}, {37.87, 32.48},
	{39.42, 29.99}, {38.36, 38.31}, {38.61, 27.43}, {37.58, 36.94}, {37.31, 40.74}, {37.22, 28.36},
	{38.73, 41.49}, {38.62, 34.71}, {37.97, 34.68}, {40.98, 37.88}, {41.02, 40.52}, {40.77, 30.40},
	{41.29, 36.33}, {37.93, 41.94}, {42.03, 35.15}, {39.75, 37.02}, {40.98, 27.51}, {40.31, 36.55},
	{41.00, 39.72}, {39.11, 39.55}, {37.16, 38.79}, {38.68, 29.41}, {38.50, 43.38}, {39.82, 34.81},
	{41.45, 31.79}, {38.37, 34.03}, {40.26, 40.23}, {37.18, 33.22}, {39.85, 33.51}, {37.88, 41.13},
	{37.52, 42.46}, {41.63, 32.34}, {41.11, 42.70}, {39.92, 44.04}, {40.65, 29.27}, {41.20, 32.62},
	{36.72, 37.12}, {37.07, 36.25}, {40.84, 31.16},
}

const nearKm = 150

var regions = map[string]string{
	"GREECE": "Yunanistan", "AEGEAN SEA": "Ege Denizi", "BLACK SEA": "Karadeniz",
	"EASTERN MEDITERRANEAN SEA": "Doğu Akdeniz", "MEDITERRANEAN SEA": "Akdeniz",
	"CYPRUS REGION": "Kıbrıs açıkları", "CYPRUS": "Kıbrıs", "CRETE": "Girit",
	"DODECANESE ISLANDS": "Onikiada", "DODECANESE IS.-TURKEY BORDER REG": "Onikiada açıkları",
	"SYRIA": "Suriye", "IRAQ": "Irak", "IRAN": "İran", "NORTHWESTERN IRAN": "İran'ın kuzeybatısı",
	"ARMENIA": "Ermenistan", "GEORGIA (SAK'ART'VELO)": "Gürcistan", "BULGARIA": "Bulgaristan",
	"ROMANIA": "Romanya", "UKRAINE": "Ukrayna", "JORDAN - SYRIA REGION": "Ürdün - Suriye",
	"CRIMEA REGION, RUSSIA": "Kırım açıkları",
}

// Locate names a point for sources that only give a broad English region.
func Locate(region string, lat, lon float64) (place, province string) {
	key := strings.ToUpper(strings.TrimSpace(region))
	if strings.Contains(key, "TURKEY") {
		best := math.Inf(1)
		for i, c := range centers {
			if d := DistanceKm(lat, lon, c[0], c[1]); d < best {
				best, province = d, Provinces[i]
			}
		}
		if best <= nearKm {
			return province + " yakınları", province
		}
		province = ""
	}
	if name, ok := regions[key]; ok {
		return name, ""
	}
	if key == "" {
		return "Konum bilgisi yok", ""
	}
	return titleCase(key), ""
}
