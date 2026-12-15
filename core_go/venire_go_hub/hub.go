package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"slices"
	"sync"
)

const protocolVersion = 1
const maxFrameBytes = 1024 * 1024

type Descriptor struct {
	PluginID     string   `json:"plugin_id"`
	Capabilities []string `json:"capabilities"`
	Dependencies []string `json:"dependencies"`
}

type EventFrame struct {
	Name    string          `json:"name"`
	Payload json.RawMessage `json:"payload"`
}

type RequestFrame struct {
	ProtocolVersion uint16          `json:"protocol_version"`
	RequestID       string          `json:"request_id"`
	PluginID        string          `json:"plugin_id"`
	Capability      string          `json:"capability"`
	Payload         json.RawMessage `json:"payload"`
}

type ControlFrame struct {
	ProtocolVersion uint16 `json:"protocol_version"`
	PluginID        string `json:"plugin_id"`
}

type RequestControlFrame struct {
	ProtocolVersion uint16 `json:"protocol_version"`
	RequestID       string `json:"request_id"`
	PluginID        string `json:"plugin_id"`
}

type PluginError struct {
	PluginID  *string `json:"plugin_id,omitempty"`
	RequestID *string `json:"request_id,omitempty"`
	Category  string  `json:"category"`
	Message   string  `json:"message"`
}

type HubResponse struct {
	ProtocolVersion uint16          `json:"protocol_version"`
	RequestID       *string         `json:"request_id,omitempty"`
	PluginID        *string         `json:"plugin_id,omitempty"`
	Result          json.RawMessage `json:"result,omitempty"`
	Events          []EventFrame    `json:"events,omitempty"`
	Error           *PluginError    `json:"error,omitempty"`
}

type DiscoveryResponse struct {
	ProtocolVersion uint16       `json:"protocol_version"`
	Plugins         []Descriptor `json:"plugins"`
	Error           *PluginError `json:"error,omitempty"`
}

type Invocation struct {
	Result json.RawMessage
	Events []EventFrame
}

type Plugin interface {
	Descriptor() Descriptor
	Start(context.Context) error
	Invoke(context.Context, RequestFrame) (Invocation, error)
	Stop(context.Context) error
}

type activePlugin struct {
	plugin   Plugin
	stopping bool
	inflight sync.WaitGroup
}

type requestKey struct {
	pluginID  string
	requestID string
}

type pendingRequest struct {
	running bool
	ctx     context.Context
	cancel  context.CancelFunc
}

type Hub struct {
	lifecycle  sync.Mutex
	mu         sync.Mutex
	plugins    map[string]Plugin
	active     map[string]*activePlugin
	requests   map[requestKey]*pendingRequest
	startOrder []string
}

func newHub(plugins []Plugin) *Hub {
	registered := make(map[string]Plugin, len(plugins))
	for _, plugin := range plugins {
		id := plugin.Descriptor().PluginID
		if !validName(id) || registered[id] != nil {
			panic("invalid or duplicate built-in Go plugin ID")
		}
		registered[id] = plugin
	}
	return &Hub{
		plugins:  registered,
		active:   make(map[string]*activePlugin),
		requests: make(map[requestKey]*pendingRequest),
	}
}

func defaultHub() *Hub {
	return newHub([]Plugin{&echoPlugin{}, &counterPlugin{}})
}

func (h *Hub) discover() DiscoveryResponse {
	h.mu.Lock()
	defer h.mu.Unlock()
	plugins := make([]Descriptor, 0, len(h.plugins))
	for _, plugin := range h.plugins {
		plugins = append(plugins, plugin.Descriptor())
	}
	sortDescriptors(plugins)
	return DiscoveryResponse{ProtocolVersion: protocolVersion, Plugins: plugins}
}

func (h *Hub) start(pluginID string) HubResponse {
	h.lifecycle.Lock()
	defer h.lifecycle.Unlock()
	return h.startLocked(pluginID)
}

func (h *Hub) startLocked(pluginID string) HubResponse {
	h.mu.Lock()
	plugin, known := h.plugins[pluginID]
	_, alreadyActive := h.active[pluginID]
	h.mu.Unlock()
	if !known {
		return failure(pluginID, "", "unknown_plugin", "plugin is not in the Hub registry")
	}
	if alreadyActive {
		return failure(pluginID, "", "duplicate_plugin", "plugin is already active")
	}
	if err := safeStart(plugin); err != nil {
		rollbackErr := safeStop(plugin)
		message := "plugin startup failed and partial resources were rolled back"
		if errors.Is(err, errPluginPanic) {
			return failure(pluginID, "", "plugin_panic", message)
		}
		if rollbackErr != nil {
			return failure(pluginID, "", "start_failed", message+"; cleanup also failed")
		}
		return failure(pluginID, "", "start_failed", message)
	}

	h.mu.Lock()
	h.active[pluginID] = &activePlugin{plugin: plugin}
	h.startOrder = append(h.startOrder, pluginID)
	h.mu.Unlock()
	return success(pluginID, "", json.RawMessage(`{"started":true}`), nil)
}

func (h *Hub) begin(frame RequestControlFrame) HubResponse {
	if frame.ProtocolVersion != protocolVersion {
		return failure(frame.PluginID, frame.RequestID, "unsupported_version", "request protocol version is unsupported")
	}
	if !validName(frame.RequestID) {
		return failure(frame.PluginID, frame.RequestID, "invalid_frame", "request ID is invalid")
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	active, exists := h.active[frame.PluginID]
	if !exists || active.stopping {
		return failure(frame.PluginID, frame.RequestID, "dependency_unavailable", "plugin is not active")
	}
	key := requestKey{frame.PluginID, frame.RequestID}
	if _, exists := h.requests[key]; exists {
		return failure(frame.PluginID, frame.RequestID, "invalid_frame", "request ID is already active")
	}
	ctx, cancel := context.WithCancel(context.Background())
	h.requests[key] = &pendingRequest{ctx: ctx, cancel: cancel}
	return success(frame.PluginID, frame.RequestID, json.RawMessage(`{"begun":true}`), nil)
}

func (h *Hub) request(frame RequestFrame) HubResponse {
	if frame.ProtocolVersion != protocolVersion {
		return failure(frame.PluginID, frame.RequestID, "unsupported_version", "request protocol version is unsupported")
	}
	key := requestKey{frame.PluginID, frame.RequestID}
	h.mu.Lock()
	active := h.active[frame.PluginID]
	request := h.requests[key]
	if active == nil || active.stopping || request == nil || request.running {
		h.mu.Unlock()
		return failure(frame.PluginID, frame.RequestID, "dependency_unavailable", "plugin or request is not ready")
	}
	request.running = true
	active.inflight.Add(1)
	h.mu.Unlock()

	defer func() {
		request.cancel()
		h.mu.Lock()
		delete(h.requests, key)
		h.mu.Unlock()
		active.inflight.Done()
	}()
	if !validName(frame.Capability) || !contains(active.plugin.Descriptor().Capabilities, frame.Capability) {
		return failure(frame.PluginID, frame.RequestID, "unknown_capability", "plugin did not declare this capability")
	}
	if len(frame.Payload) == 0 || len(frame.Payload) > maxFrameBytes {
		return failure(frame.PluginID, frame.RequestID, "frame_too_large", "request payload is empty or exceeds the 1 MiB limit")
	}
	if !json.Valid(frame.Payload) {
		return failure(frame.PluginID, frame.RequestID, "invalid_frame", "request payload is not valid JSON")
	}
	if request.ctx.Err() != nil {
		return failure(frame.PluginID, frame.RequestID, "cancelled", "request was cancelled before dispatch")
	}

	invocation, err := safeInvoke(active.plugin, request.ctx, frame)
	if err != nil {
		if errors.Is(err, errPluginPanic) {
			return failure(frame.PluginID, frame.RequestID, "plugin_panic", "plugin panicked during invocation")
		}
		if errors.Is(err, context.Canceled) || errors.Is(request.ctx.Err(), context.Canceled) {
			return failure(frame.PluginID, frame.RequestID, "cancelled", "request was cancelled")
		}
		return failure(frame.PluginID, frame.RequestID, "invoke_failed", "plugin invocation failed")
	}
	if request.ctx.Err() != nil {
		return failure(frame.PluginID, frame.RequestID, "cancelled", "request was cancelled")
	}
	if len(invocation.Result) == 0 || len(invocation.Result) > maxFrameBytes || !json.Valid(invocation.Result) {
		return failure(frame.PluginID, frame.RequestID, "invalid_response", "plugin returned an invalid or oversized result")
	}
	return success(frame.PluginID, frame.RequestID, invocation.Result, invocation.Events)
}

func (h *Hub) cancel(frame RequestControlFrame) HubResponse {
	if frame.ProtocolVersion != protocolVersion {
		return failure(frame.PluginID, frame.RequestID, "unsupported_version", "request protocol version is unsupported")
	}
	h.mu.Lock()
	request, exists := h.requests[requestKey{frame.PluginID, frame.RequestID}]
	h.mu.Unlock()
	if !exists {
		return success(frame.PluginID, frame.RequestID, json.RawMessage(`{"cancelled":false}`), nil)
	}
	request.cancel()
	return success(frame.PluginID, frame.RequestID, json.RawMessage(`{"cancelled":true}`), nil)
}

func (h *Hub) stop(pluginID string) HubResponse {
	h.lifecycle.Lock()
	defer h.lifecycle.Unlock()
	return h.stopLocked(pluginID)
}

func (h *Hub) stopLocked(pluginID string) HubResponse {
	h.mu.Lock()
	active, exists := h.active[pluginID]
	if !exists {
		h.mu.Unlock()
		return success(pluginID, "", json.RawMessage(`{"stopped":true}`), nil)
	}
	// lifecycle serializes start, stop and shutdown. Only dispatch races with stop.
	active.stopping = true
	for key, request := range h.requests {
		if key.pluginID == pluginID {
			request.cancel()
			if !request.running {
				delete(h.requests, key)
			}
		}
	}
	h.mu.Unlock()

	active.inflight.Wait()
	err := safeStop(active.plugin)

	h.mu.Lock()
	delete(h.active, pluginID)
	h.startOrder = slices.DeleteFunc(h.startOrder, func(id string) bool { return id == pluginID })
	h.mu.Unlock()
	if err != nil {
		if errors.Is(err, errPluginPanic) {
			return failure(pluginID, "", "plugin_panic", "plugin panicked during cleanup")
		}
		return failure(pluginID, "", "shutdown_failed", "plugin cleanup failed")
	}
	return success(pluginID, "", json.RawMessage(`{"stopped":true}`), nil)
}

func (h *Hub) shutdown() HubResponse {
	h.lifecycle.Lock()
	defer h.lifecycle.Unlock()
	h.mu.Lock()
	order := append([]string(nil), h.startOrder...)
	h.mu.Unlock()
	var firstErr *HubResponse
	for index := len(order) - 1; index >= 0; index-- {
		response := h.stopLocked(order[index])
		if response.Error != nil && firstErr == nil {
			copy := response
			firstErr = &copy
		}
	}
	if firstErr != nil {
		return failure("", "", "shutdown_failed", "cleanup failed for "+*firstErr.PluginID)
	}
	return success("", "", json.RawMessage(`{"stopped":true}`), nil)
}

func safeStart(plugin Plugin) (err error) {
	defer func() {
		if recover() != nil {
			err = errPluginPanic
		}
	}()
	return plugin.Start(context.Background())
}

func safeInvoke(plugin Plugin, ctx context.Context, frame RequestFrame) (invocation Invocation, err error) {
	defer func() {
		if recover() != nil {
			err = errPluginPanic
		}
	}()
	return plugin.Invoke(ctx, frame)
}

func safeStop(plugin Plugin) (err error) {
	defer func() {
		if recover() != nil {
			err = errPluginPanic
		}
	}()
	return plugin.Stop(context.Background())
}

var errPluginPanic = errors.New("plugin panicked")

func success(pluginID, requestID string, result json.RawMessage, events []EventFrame) HubResponse {
	var pluginPointer, requestPointer *string
	if pluginID != "" {
		pluginPointer = &pluginID
	}
	if requestID != "" {
		requestPointer = &requestID
	}
	return HubResponse{
		ProtocolVersion: protocolVersion,
		RequestID:       requestPointer,
		PluginID:        pluginPointer,
		Result:          result,
		Events:          events,
	}
}

func failure(pluginID, requestID, category, message string) HubResponse {
	var pluginPointer, requestPointer *string
	if pluginID != "" {
		pluginPointer = &pluginID
	}
	if requestID != "" {
		requestPointer = &requestID
	}
	return HubResponse{
		ProtocolVersion: protocolVersion,
		RequestID:       requestPointer,
		PluginID:        pluginPointer,
		Error: &PluginError{
			PluginID:  pluginPointer,
			RequestID: requestPointer,
			Category:  category,
			Message:   message,
		},
	}
}

func validName(value string) bool {
	if len(value) == 0 || len(value) > 128 || !isAlphaNumeric(value[0]) {
		return false
	}
	for index := 0; index < len(value); index++ {
		b := value[index]
		if !isAlphaNumeric(b) && b != '.' && b != '_' && b != '-' {
			return false
		}
	}
	return true
}

func isAlphaNumeric(value byte) bool {
	return value >= 'a' && value <= 'z' || value >= 'A' && value <= 'Z' || value >= '0' && value <= '9'
}

func contains(values []string, item string) bool {
	for _, value := range values {
		if value == item {
			return true
		}
	}
	return false
}

func sortDescriptors(values []Descriptor) {
	for index := 1; index < len(values); index++ {
		for cursor := index; cursor > 0 && values[cursor].PluginID < values[cursor-1].PluginID; cursor-- {
			values[cursor], values[cursor-1] = values[cursor-1], values[cursor]
		}
	}
}

func decodeStrict[T any](raw []byte) (T, error) {
	var value T
	if len(raw) == 0 || len(raw) > maxFrameBytes {
		return value, fmt.Errorf("frame is empty or exceeds the 1 MiB limit")
	}
	decoder := json.NewDecoder(bytes.NewReader(raw))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&value); err != nil {
		return value, err
	}
	var trailing any
	if err := decoder.Decode(&trailing); err != io.EOF {
		return value, fmt.Errorf("frame contains trailing JSON")
	}
	return value, nil
}
