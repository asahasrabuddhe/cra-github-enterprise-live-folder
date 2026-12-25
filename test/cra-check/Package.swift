// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "cra-check",
    platforms: [.macOS(.v14)],
    dependencies: [.package(path: Context.environment["CRA_SOURCE"]! + "/Packages/CraCore")],
    targets: [.executableTarget(name: "cra-check", dependencies: ["CraCore"])])
