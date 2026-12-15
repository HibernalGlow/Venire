package main

import (
	"context"
	"encoding/json"
	"errors"
	"reflect"
	"sync"
	"testing"
	"time"
)

type testPlugin struct {
	descriptor Descriptor
	startErr   error
	startPanic bool
	callPanic  bool
	started    int
	stopped    int
	stopOrder  *[]string
	mu         *sync.Mutex
}

func (p *testPlugin) Descriptor() Descriptor { return p.descriptor }

func (p *testPlugin) Start(context.Context) error {
	p.started++
	if p.startPanic {
		panic("fixture panic")
	}
	return p.startErr
}

func (p *testPlugin) Invoke(_ context.Context, frame RequestFrame) (Invocation, error) {
	if p.callPanic {
		panic("fixture panic")
	}
	return Invocation{Result: append(json.RawMessage(nil), frame.Payload...)}, nil
}

func (p *testPlugin) Stop(context.Context) error {
	p.stopped++
	if p.stopOrder != nil {
		p.mu.Lock()
		*p.stopOrder = append(*p.stopOrder, p.descriptor.PluginID)
		p.mu.Unlock()
	}
	return nil
}

func TestHubRunsTwoPluginsInOneRegistryAndStopsLIFO(t *testing.T) {
	var mu sync.Mutex
	var stopped []string
	first := &testPlugin{descriptor: Descriptor{PluginID: "demo.first", Capabilities: []string{"demo.first"}}, stopOrder: &stopped, mu: &mu}
	second := &testPlugin{descriptor: Descriptor{PluginID: "demo.second", Capabilities: []string{"demo.second"}}, stopOrder: &stopped, mu: &mu}
	hub := newHub([]Plugin{first, second})

	if response := hub.start("demo.first"); response.Error != nil {
		t.Fatalf("start first: %+v", response.Error)
	}
	if response := hub.start("demo.second"); response.Error != nil {
		t.Fatalf("start second: %+v", response.Error)
	}
	discovery := hub.discover()
	if len(discovery.Plugins) != 2 {
		t.Fatalf("discovered %d plugins, want 2", len(discovery.Plugins))
	}
	if response := hub.shutdown(); response.Error != nil {
		t.Fatalf("shutdown: %+v", response.Error)
	}
	if !reflect.DeepEqual(stopped, []string{"demo.second", "demo.first"}) {
		t.Fatalf("stop order = %v", stopped)
	}
}

func TestHubRollsBackPartialStartup(t *testing.T) {
	plugin := &testPlugin{
		descriptor: Descriptor{PluginID: "demo.fail", Capabilities: []string{"demo.fail"}},
		startErr:   errors.New("fixture start failure"),
	}
	hub := newHub([]Plugin{plugin})
	response := hub.start("demo.fail")
	if response.Error == nil || response.Error.Category != "start_failed" {
		t.Fatalf("startup error = %+v", response.Error)
	}
	if plugin.started != 1 || plugin.stopped != 1 {
		t.Fatalf("partial startup not rolled back: started=%d stopped=%d", plugin.started, plugin.stopped)
	}
}

func TestHubConvertsPluginPanicsToStructuredErrors(t *testing.T) {
	plugin := &testPlugin{
		descriptor: Descriptor{PluginID: "demo.panic", Capabilities: []string{"demo.panic"}},
		callPanic:  true,
	}
	hub := newHub([]Plugin{plugin})
	if response := hub.start("demo.panic"); response.Error != nil {
		t.Fatalf("start: %+v", response.Error)
	}
	if response := hub.begin(RequestControlFrame{ProtocolVersion: protocolVersion, PluginID: "demo.panic", RequestID: "request-1"}); response.Error != nil {
		t.Fatalf("begin: %+v", response.Error)
	}
	response := hub.request(RequestFrame{
		ProtocolVersion: protocolVersion,
		RequestID:       "request-1",
		PluginID:        "demo.panic",
		Capability:      "demo.panic",
		Payload:         json.RawMessage(`{}`),
	})
	if response.Error == nil || response.Error.Category != "plugin_panic" {
		t.Fatalf("panic error = %+v", response.Error)
	}
	_ = hub.shutdown()
}

func TestHubCancellationReachesInFlightCall(t *testing.T) {
	plugin := &blockingPlugin{
		descriptor: Descriptor{PluginID: "demo.blocking", Capabilities: []string{"demo.blocking"}},
		entered:    make(chan struct{}),
	}
	hub := newHub([]Plugin{plugin})
	if response := hub.start("demo.blocking"); response.Error != nil {
		t.Fatalf("start: %+v", response.Error)
	}
	if response := hub.begin(RequestControlFrame{ProtocolVersion: protocolVersion, PluginID: "demo.blocking", RequestID: "request-2"}); response.Error != nil {
		t.Fatalf("begin: %+v", response.Error)
	}
	done := make(chan HubResponse, 1)
	go func() {
		done <- hub.request(RequestFrame{
			ProtocolVersion: protocolVersion,
			RequestID:       "request-2",
			PluginID:        "demo.blocking",
			Capability:      "demo.blocking",
			Payload:         json.RawMessage(`{}`),
		})
	}()
	select {
	case <-plugin.entered:
	case <-time.After(time.Second):
		t.Fatal("blocking plugin did not start")
	}
	hub.cancel(RequestControlFrame{ProtocolVersion: protocolVersion, PluginID: "demo.blocking", RequestID: "request-2"})
	select {
	case response := <-done:
		if response.Error == nil || response.Error.Category != "cancelled" {
			t.Fatalf("cancel response = %+v", response.Error)
		}
	case <-time.After(time.Second):
		t.Fatal("cancelled request did not finish")
	}
	_ = hub.shutdown()
}

func TestDecodeStrictRejectsUnknownAndTrailingFields(t *testing.T) {
	if _, err := decodeStrict[ControlFrame]([]byte(`{"protocol_version":1,"plugin_id":"demo.echo","extra":true}`)); err == nil {
		t.Fatal("unknown field was accepted")
	}
	if _, err := decodeStrict[ControlFrame]([]byte(`{"protocol_version":1,"plugin_id":"demo.echo"} {}`)); err == nil {
		t.Fatal("trailing JSON was accepted")
	}
}

type blockingPlugin struct {
	descriptor Descriptor
	entered    chan struct{}
}

func (p *blockingPlugin) Descriptor() Descriptor    { return p.descriptor }
func (*blockingPlugin) Start(context.Context) error { return nil }
func (p *blockingPlugin) Invoke(ctx context.Context, _ RequestFrame) (Invocation, error) {
	close(p.entered)
	<-ctx.Done()
	return Invocation{}, ctx.Err()
}
func (*blockingPlugin) Stop(context.Context) error { return nil }

func TestReservationsArePerPluginAndRetireOnStopOrRejection(t *testing.T) {
	h := defaultHub()
	echo := RequestControlFrame{ProtocolVersion: protocolVersion, PluginID: "demo.echo", RequestID: "same"}
	counter := RequestControlFrame{ProtocolVersion: protocolVersion, PluginID: "demo.counter", RequestID: "same"}
	for _, ctl := range []RequestControlFrame{echo, counter} {
		if r := h.start(ctl.PluginID); r.Error != nil {
			t.Fatal(r.Error)
		}
		if r := h.begin(ctl); r.Error != nil {
			t.Fatal(r.Error)
		}
		if r := h.begin(ctl); r.Error == nil || r.Error.Category != "invalid_frame" {
			t.Fatal("duplicate accepted")
		}
	}
	h.cancel(echo)
	count := h.request(RequestFrame{protocolVersion, "same", "demo.counter", "demo.count", json.RawMessage("null")})
	if count.Error != nil {
		t.Fatalf("unrelated plugin was cancelled: %+v", count.Error)
	}
	frame := RequestFrame{protocolVersion, "same", "demo.echo", "demo.echo", json.RawMessage("null")}
	if r := h.request(frame); r.Error == nil || r.Error.Category != "cancelled" {
		t.Fatal("cancel before dispatch was lost")
	}
	if r := h.begin(echo); r.Error != nil {
		t.Fatal(r.Error)
	}
	frame.Capability = "wrong"
	if r := h.request(frame); r.Error == nil || r.Error.Category != "unknown_capability" {
		t.Fatal("wrong capability was accepted")
	}
	if r := h.begin(echo); r.Error != nil {
		t.Fatal("rejected request leaked its reservation")
	}
	if r := h.shutdown(); r.Error != nil {
		t.Fatal(r.Error)
	}
	if len(h.requests) != 0 || len(h.startOrder) != 0 || len(h.active) != 0 {
		t.Fatal("shutdown retained stale state")
	}
}

func TestStopCancelsAndDrainsBeforeReturning(t *testing.T) {
	p := &blockingPlugin{descriptor: Descriptor{PluginID: "demo.wait", Capabilities: []string{"demo.wait"}}, entered: make(chan struct{})}
	h := newHub([]Plugin{p})
	if r := h.start("demo.wait"); r.Error != nil {
		t.Fatal(r.Error)
	}
	if r := h.begin(RequestControlFrame{protocolVersion, "id", "demo.wait"}); r.Error != nil {
		t.Fatal(r.Error)
	}
	results := make(chan HubResponse, 1)
	go func() {
		results <- h.request(RequestFrame{protocolVersion, "id", "demo.wait", "demo.wait", json.RawMessage("{}")})
	}()
	select {
	case <-p.entered:
	case <-time.After(time.Second):
		t.Fatal("no request")
	}
	stop := make(chan HubResponse, 1)
	go func() { stop <- h.stop("demo.wait") }()
	select {
	case r := <-stop:
		if r.Error != nil || len(h.requests) != 0 {
			t.Fatal("cleanup did not drain")
		}
	case <-time.After(time.Second):
		t.Fatal("stop timed out")
	}
	if r := <-results; r.Error == nil || r.Error.Category != "cancelled" {
		t.Fatal("invoke was not cancelled")
	}
}
