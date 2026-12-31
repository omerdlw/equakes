package source

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"
)

func server(t *testing.T, status int, body []byte) *httptest.Server {
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(status)
		w.Write(body)
	}))
	t.Cleanup(s.Close)
	return s
}

func TestKandilli(t *testing.T) {
	page, err := os.ReadFile("testdata/kandilli.html")
	if err != nil {
		t.Fatal(err)
	}
	s := server(t, 200, page)
	records, err := KandilliSource{s.Client(), s.URL}.Fetch(context.Background(), time.Time{})
	if err != nil || len(records) <= 100 {
		t.Fatalf("got %d records, %v", len(records), err)
	}
}

func TestKandilliLine(t *testing.T) {
	got := ParseKandilli("2026.11.24 15:31:42  38.8163   28.7257       22.8      -.-  1.1  -.-   CANSA-SELENDI (MANISA)                            İlksel\r")
	if len(got) != 1 || got[0].ID != "kandilli-2026-11-24T12:31:42.000Z" || got[0].MagnitudeType != "ML" || got[0].Revised {
		t.Fatalf("%+v", got)
	}
}

func TestAFAD(t *testing.T) {
	body, err := os.ReadFile("testdata/afad.json")
	if err != nil {
		t.Fatal(err)
	}
	records, err := ParseAFAD(body)
	if err != nil || len(records) == 0 {
		t.Fatalf("got %d records, %v", len(records), err)
	}
	if _, err := ParseAFAD([]byte(`{}`)); err == nil {
		t.Error("an object is not a list")
	}
}

func TestFailures(t *testing.T) {
	for _, s := range []*httptest.Server{server(t, 503, nil), server(t, 200, []byte("<html>bakım</html>")), server(t, 200, []byte("[]"))} {
		if _, err := (AFADSource{s.Client(), s.URL}).Fetch(context.Background(), time.Now()); err == nil {
			t.Error("AFAD should fail")
		}
		if _, err := (KandilliSource{s.Client(), s.URL}).Fetch(context.Background(), time.Now()); err == nil {
			t.Error("Kandilli should fail")
		}
	}
}
