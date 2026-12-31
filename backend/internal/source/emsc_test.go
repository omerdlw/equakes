package source

import "testing"

func TestParseEMSC(t *testing.T) {
	body := []byte(`{"features":[
	 {"properties":{"unid":"20261224_0000178","time":"2026-12-24T13:05:52.2Z","flynn_region":"EASTERN TURKEY","lat":38.92,"lon":43.65,"depth":8.1,"mag":2.5,"magtype":"ml","evtype":"ke"}},
	 {"properties":{"unid":"x","time":"2026-12-24T12:00:00.0Z","flynn_region":"DODECANESE IS.-TURKEY BORDER REG","lat":36.9,"lon":27.2,"depth":5,"mag":3.1,"magtype":"md","evtype":"ke"}},
	 {"properties":{"unid":"blast","time":"2026-12-24T11:00:00.0Z","flynn_region":"WESTERN TURKEY","lat":39,"lon":28,"depth":0,"mag":2,"magtype":"ml","evtype":"qb"}},
	 {"properties":{"unid":"","time":"bad","lat":39,"lon":28,"mag":2}}]}`)
	got, err := ParseEMSC(body)
	if err != nil || len(got) != 2 {
		t.Fatalf("err %v, got %+v", err, got)
	}
	first := got[0]
	if first.ID != "emsc-20261224_0000178" || first.MagnitudeType != "ML" || *first.DepthKm != 8.1 {
		t.Fatalf("got %+v", first)
	}
	if first.Province == nil || *first.Province != "Van" || first.Place != "Van yakınları" {
		t.Fatalf("place %q", first.Place)
	}
	if got[1].Province != nil && got[1].Place == "" {
		t.Fatalf("place %q", got[1].Place)
	}
}
