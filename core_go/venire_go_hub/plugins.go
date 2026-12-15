package main

import (
	"context"
	"encoding/json"
	"sync"
)

type echoPlugin struct{}

func (*echoPlugin) Descriptor() Descriptor {
	return Descriptor{PluginID: "demo.echo", Capabilities: []string{"demo.echo"}, Dependencies: []string{}}
}

func (*echoPlugin) Start(context.Context) error { return nil }

func (*echoPlugin) Invoke(_ context.Context, frame RequestFrame) (Invocation, error) {
	return Invocation{
		Result: append(json.RawMessage(nil), frame.Payload...),
		Events: []EventFrame{{Name: "demo.echo.completed", Payload: append(json.RawMessage(nil), frame.Payload...)}},
	}, nil
}

func (*echoPlugin) Stop(context.Context) error { return nil }

type counterPlugin struct {
	mu    sync.Mutex
	count uint64
}

func (*counterPlugin) Descriptor() Descriptor {
	return Descriptor{PluginID: "demo.counter", Capabilities: []string{"demo.count"}, Dependencies: []string{"demo.echo"}}
}

func (p *counterPlugin) Start(context.Context) error {
	p.mu.Lock()
	p.count = 0
	p.mu.Unlock()
	return nil
}

func (p *counterPlugin) Invoke(_ context.Context, _ RequestFrame) (Invocation, error) {
	p.mu.Lock()
	p.count++
	count := p.count
	p.mu.Unlock()
	result, _ := json.Marshal(map[string]uint64{"count": count})
	return Invocation{Result: result}, nil
}

func (p *counterPlugin) Stop(context.Context) error {
	p.mu.Lock()
	p.count = 0
	p.mu.Unlock()
	return nil
}
