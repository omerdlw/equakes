package quake

import (
	"regexp"
	"strings"
	"unicode"

	"golang.org/x/text/unicode/norm"
)

// Fold upper-cases text without accents, so "Iğdır" and "IGDIR" match.
func Fold(text string) string {
	text = strings.NewReplacer("İ", "I", "ı", "i").Replace(text)
	var b strings.Builder
	for _, r := range norm.NFD.String(text) {
		if !unicode.Is(unicode.M, r) {
			b.WriteRune(unicode.ToUpper(r))
		}
	}
	return b.String()
}

var provinceByKey = func() map[string]string {
	m := map[string]string{
		"AFYON": "Afyonkarahisar", "ICEL": "Mersin", "KMARAS": "Kahramanmaraş",
		"K.MARAS": "Kahramanmaraş", "MARAS": "Kahramanmaraş",
		"URFA": "Şanlıurfa", "ANTEP": "Gaziantep",
	}
	for _, name := range Provinces {
		m[Fold(name)] = name
	}
	return m
}()

// ProvinceFrom returns the province named by text, or "".
func ProvinceFrom(text string) string { return provinceByKey[Fold(strings.TrimSpace(text))] }

func capitalize(word string) string {
	lower := []rune(strings.ToLower(strings.NewReplacer("İ", "i", "I", "i").Replace(word)))
	for i, r := range lower {
		if unicode.IsLetter(r) {
			lower[i] = unicode.TurkishCase.ToUpper(r)
			break
		}
	}
	return string(lower)
}

func titleCase(text string) string {
	var b strings.Builder
	start := 0
	for i, r := range text {
		if r == '-' || unicode.IsSpace(r) {
			b.WriteString(capitalize(text[start:i]))
			b.WriteRune(r)
			start = i + len(string(r))
		}
	}
	b.WriteString(capitalize(text[start:]))
	return b.String()
}

var (
	offshoreMark = regexp.MustCompile(`(?i)\s*-\s*\[\s*[\d.,]+\s*km\s*\]\s*`)
	waterSplit   = regexp.MustCompile(`\s+-\s+`)
	spaces       = regexp.MustCompile(`\s+`)
	dashParen    = regexp.MustCompile(`-\s*\(`)
	lastGroup    = regexp.MustCompile(`\(([^()]+)\)\s*$`)
)

func offshore(text string) (near, rest string) {
	at := offshoreMark.FindStringIndex(text)
	if at == nil {
		return "", text
	}
	head := strings.TrimSpace(text[:at[0]])
	near = strings.TrimSpace(text[at[1]:])
	if strings.HasSuffix(head, ")") {
		return near, head
	}
	parts := waterSplit.Split(head, -1)
	water := strings.TrimSpace(parts[len(parts)-1])
	switch {
	case near == "" && water != "":
		return near, water
	case near == "":
		return near, text
	case water == "":
		return near, near
	}
	return near, water + ", " + near
}

// Place turns a source's location text into a readable name and its province.
func Place(raw string) (place, province string) {
	near, text := offshore(spaces.ReplaceAllString(strings.TrimSpace(raw), " "))
	mixed := strings.IndexFunc(text, unicode.IsLower) >= 0
	place = text
	if !mixed {
		place = titleCase(dashParen.ReplaceAllString(text, " ("))
	}
	if m := lastGroup.FindStringSubmatchIndex(place); m != nil {
		province = ProvinceFrom(place[m[2]:m[3]])
		if province != "" && !mixed {
			place = place[:m[0]] + "(" + province + ")"
		}
		if province == "" {
			parts := strings.Split(strings.TrimSpace(place[:m[0]]), "-")
			province = ProvinceFrom(parts[len(parts)-1])
		}
	} else {
		province = ProvinceFrom(place)
	}
	if province == "" && near != "" {
		_, province = Place(near)
	}
	return place, province
}

// Optional returns nil for an empty string.
func Optional(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}
