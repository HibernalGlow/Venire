// Standalone native ORT probe; no application, FRB, or SR backend required.
#include <onnxruntime_cxx_api.h>
#include <array>
#include <chrono>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <string>
#include <sys/resource.h>
#include <vector>

namespace fs = std::filesystem;
using Clock = std::chrono::steady_clock;
constexpr int side = 512;
constexpr size_t plane = side * side;

static double elapsed(Clock::time_point start) {
    return std::chrono::duration<double, std::milli>(Clock::now() - start).count();
}

template <class T>
static std::vector<T> read_exact(const fs::path& path, size_t count) {
    std::vector<T> data(count);
    std::ifstream f(path, std::ios::binary);
    if (!f.read(reinterpret_cast<char*>(data.data()), count * sizeof(T)) ||
        f.peek() != std::char_traits<char>::eof()) {
        throw std::runtime_error("Invalid input file: " + path.string());
    }
    return data;
}

static int run(int argc, char** argv) {
    if (argc == 2 && std::string(argv[1]) == "--providers") {
        std::cout << Ort::GetVersionString() << '\n';
        for (const auto& p : Ort::GetAvailableProviders()) std::cout << p << '\n';
        return 0;
    }
    if (argc != 8) {
        throw std::runtime_error("MODEL EP cpu_threads FIXTURE_DIR OUT_DIR REPS PROFILE(0/1)");
    }
    const std::string ep = argv[2];
    const fs::path input = argv[4], out = argv[5];
    const int repeats = std::stoi(argv[6]);
    const bool profile = std::string(argv[7]) == "1";
    if (repeats < 1) throw std::runtime_error("REPS must be positive");
    fs::create_directories(out);
    Ort::Env env(ORT_LOGGING_LEVEL_WARNING, "cleanup-probe");
    Ort::SessionOptions options;
    options.SetIntraOpNumThreads(std::stoi(argv[3]));
    options.SetGraphOptimizationLevel(GraphOptimizationLevel::ORT_ENABLE_ALL);
    if (profile) options.EnableProfiling((out / "trace").c_str());
    if (ep == "webgpu") {
        options.AppendExecutionProvider("WebGPU");
    } else if (ep == "coreml") {
        options.AppendExecutionProvider("CoreML", {{"ModelFormat", "MLProgram"},
            {"MLComputeUnits", "ALL"}, {"RequireStaticInputShapes", "0"}});
    } else if (ep != "cpu") {
        throw std::runtime_error("Unknown provider: " + ep);
    }
    auto start = Clock::now();
    Ort::Session sess(env, argv[1], options);
    std::cout << "{\"event\":\"session\",\"build_ms\":" << elapsed(start) << "}\n" << std::flush;
    Ort::AllocatorWithDefaultOptions alloc;
    auto image_name = sess.GetInputNameAllocated(0, alloc);
    auto mask_name = sess.GetInputNameAllocated(1, alloc);
    auto output_name = sess.GetOutputNameAllocated(0, alloc);
    if (std::string(image_name.get()) != "image" || std::string(mask_name.get()) != "mask") {
        throw std::runtime_error("Unexpected image/mask signature");
    }
    const bool is_uint8 = sess.GetInputTypeInfo(0).GetTensorTypeAndShapeInfo().GetElementType()
        == ONNX_TENSOR_ELEMENT_DATA_TYPE_UINT8;
    const char* names[] = {image_name.get(), mask_name.get()};
    const char* outputs[] = {output_name.get()};
    const auto memory = Ort::MemoryInfo::CreateCpu(OrtArenaAllocator, OrtMemTypeDefault);
    const std::array<int64_t, 4> image_shape = {1, 3, side, side};
    const std::array<int64_t, 4> mask_shape = {1, 1, side, side};
    const std::vector<std::string> fixtures = {"white", "black", "gradient", "screentone", "crossline", "hidden_line"};
    for (int rep = -1; rep < repeats; ++rep) {
        for (size_t i = 0; i < fixtures.size(); ++i) {
            // One cold call then cycle fixture order to avoid measuring the same case last.
            if (rep == -1 && i != 0) break;
            const auto& id = fixtures[(i + (rep < 0 ? 0 : rep)) % fixtures.size()];
            auto pixels = read_exact<uint8_t>(input / (id + "-image.bin"), 3 * plane);
            auto mask = read_exact<uint8_t>(input / (id + "-mask.bin"), plane);
            std::vector<float> rgbf, maskf;
            std::array<Ort::Value, 2> values = {Ort::Value{nullptr}, Ort::Value{nullptr}};
            if (is_uint8) {
                for (auto& b : mask) b = 255 - b;  // MI-GAN: 255 is known.
                values[0] = Ort::Value::CreateTensor<uint8_t>(memory, pixels.data(), pixels.size(), image_shape.data(), 4);
                values[1] = Ort::Value::CreateTensor<uint8_t>(memory, mask.data(), mask.size(), mask_shape.data(), 4);
            } else {
                for (const auto b : pixels) rgbf.push_back(b / 255.0f);
                for (const auto b : mask) maskf.push_back(b / 255.0f);
                values[0] = Ort::Value::CreateTensor<float>(memory, rgbf.data(), rgbf.size(), image_shape.data(), 4);
                values[1] = Ort::Value::CreateTensor<float>(memory, maskf.data(), maskf.size(), mask_shape.data(), 4);
            }
            start = Clock::now();
            auto result = sess.Run(Ort::RunOptions{nullptr}, names, values.data(), 2, outputs, 1);
            const auto ms = elapsed(start);
            struct rusage usage{};
            getrusage(RUSAGE_SELF, &usage);
            std::cout << "{\"event\":\"run\",\"fixture\":\"" << id << "\",\"rep\":" << rep
                      << ",\"ms\":" << ms << ",\"maxrss_mib\":" << usage.ru_maxrss / 1048576.0 << "}\n" << std::flush;
            if (rep == 0) {
                const auto info = result[0].GetTensorTypeAndShapeInfo();
                if (info.GetShape() != std::vector<int64_t>(image_shape.begin(), image_shape.end())) {
                    throw std::runtime_error("Unexpected output shape");
                }
                const fs::path dest = out / (id + (is_uint8 ? ".u8" : ".f32"));
                std::ofstream file(dest, std::ios::binary);
                const void* data = is_uint8
                    ? static_cast<const void*>(result[0].GetTensorData<uint8_t>())
                    : static_cast<const void*>(result[0].GetTensorData<float>());
                file.write(static_cast<const char*>(data), 3 * plane * (is_uint8 ? sizeof(uint8_t) : sizeof(float)));
                if (!file) throw std::runtime_error("Cannot write " + dest.string());
            }
        }
    }
    if (profile) std::cerr << "profile " << sess.EndProfilingAllocated(alloc).get() << '\n';
    return 0;
}

int main(int argc, char** argv) {
    try { return run(argc, argv); }
    catch (const std::exception& e) { std::cerr << e.what() << '\n'; return 1; }
}
