package main

/*
#include <stdlib.h>
*/
import "C"

import (
	"encoding/json"
	"unsafe"
)

var processHub = defaultHub()

func marshalCString(value any) *C.char {
	encoded, err := json.Marshal(value)
	if err != nil {
		encoded = []byte(`{"protocol_version":1,"error":{"category":"internal","message":"response encoding failed"}}`)
	}
	if len(encoded) > maxFrameBytes {
		var pluginID, requestID string
		if response, ok := value.(HubResponse); ok {
			if response.PluginID != nil {
				pluginID = *response.PluginID
			}
			if response.RequestID != nil {
				requestID = *response.RequestID
			}
		}
		encoded, _ = json.Marshal(failure(pluginID, requestID, "frame_too_large", "response exceeds the 1 MiB limit"))
	}
	return C.CString(string(encoded))
}

func readFrame(data *C.char, size C.int) ([]byte, bool) {
	if data == nil || size <= 0 || int64(size) > maxFrameBytes {
		return nil, false
	}
	return C.GoBytes(unsafe.Pointer(data), size), true
}

func recoveredResponse(output **C.char) {
	if recover() != nil {
		*output = marshalCString(failure("", "", "internal", "Go Hub panicked at the C ABI boundary"))
	}
}

func decodeBoundary[T any](data *C.char, size C.int, pluginID, requestID string) (T, *HubResponse) {
	var zero T
	raw, valid := readFrame(data, size)
	if !valid {
		response := failure(pluginID, requestID, "invalid_frame", "input frame is empty or exceeds the 1 MiB limit")
		return zero, &response
	}
	frame, err := decodeStrict[T](raw)
	if err != nil {
		response := failure(pluginID, requestID, "invalid_frame", "input frame could not be decoded")
		return zero, &response
	}
	return frame, nil
}

//export VenireGoHubDiscover
func VenireGoHubDiscover() (output *C.char) {
	defer recoveredResponse(&output)
	return marshalCString(processHub.discover())
}

//export VenireGoHubStart
func VenireGoHubStart(data *C.char, size C.int) (output *C.char) {
	defer recoveredResponse(&output)
	frame, err := decodeBoundary[ControlFrame](data, size, "", "")
	if err != nil {
		return marshalCString(err)
	}
	if frame.ProtocolVersion != protocolVersion {
		return marshalCString(failure(frame.PluginID, "", "unsupported_version", "control protocol version is unsupported"))
	}
	return marshalCString(processHub.start(frame.PluginID))
}

//export VenireGoHubBeginRequest
func VenireGoHubBeginRequest(data *C.char, size C.int) (output *C.char) {
	defer recoveredResponse(&output)
	frame, err := decodeBoundary[RequestControlFrame](data, size, "", "")
	if err != nil {
		return marshalCString(err)
	}
	return marshalCString(processHub.begin(frame))
}

//export VenireGoHubRequest
func VenireGoHubRequest(data *C.char, size C.int) (output *C.char) {
	defer recoveredResponse(&output)
	frame, err := decodeBoundary[RequestFrame](data, size, "", "")
	if err != nil {
		return marshalCString(err)
	}
	return marshalCString(processHub.request(frame))
}

//export VenireGoHubCancel
func VenireGoHubCancel(data *C.char, size C.int) (output *C.char) {
	defer recoveredResponse(&output)
	frame, err := decodeBoundary[RequestControlFrame](data, size, "", "")
	if err != nil {
		return marshalCString(err)
	}
	return marshalCString(processHub.cancel(frame))
}

//export VenireGoHubStop
func VenireGoHubStop(data *C.char, size C.int) (output *C.char) {
	defer recoveredResponse(&output)
	frame, err := decodeBoundary[ControlFrame](data, size, "", "")
	if err != nil {
		return marshalCString(err)
	}
	if frame.ProtocolVersion != protocolVersion {
		return marshalCString(failure(frame.PluginID, "", "unsupported_version", "control protocol version is unsupported"))
	}
	return marshalCString(processHub.stop(frame.PluginID))
}

//export VenireGoHubShutdown
func VenireGoHubShutdown() (output *C.char) {
	defer recoveredResponse(&output)
	return marshalCString(processHub.shutdown())
}

//export VenireGoHubFree
func VenireGoHubFree(value *C.char) {
	if value != nil {
		C.free(unsafe.Pointer(value))
	}
}

func main() {}
