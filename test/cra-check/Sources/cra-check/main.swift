// Reads the ZIP and the plugin's answers with the code Cra itself uses.
// Usage: cra-check <plugin.zip> <describe.json> <refresh.json>
import CraCore
import Foundation

func file(_ index: Int) -> URL { URL(fileURLWithPath: CommandLine.arguments[index]) }

// The unpacked files last as long as the archive does.
let archive = try LiveFolderPluginArchive(url: file(1))
let package = archive.package
let decoder = JSONDecoder()
decoder.dateDecodingStrategy = .secondsSince1970
let presentation = try decoder.decode(LiveFolderPluginPresentation.self, from: Data(contentsOf: file(2)))
try presentation.validate()
_ = try withExtendedLifetime(archive) { try package.resource(presentation.icon) }
let snapshot = try decoder.decode(LiveFolderPluginSnapshot.self, from: Data(contentsOf: file(3)))
try snapshot.validate()
precondition(snapshot.items.count == 2 && snapshot.items.allSatisfy { $0.createdAt != nil }, "Cra lost part of an item")
print("Cra accepts \(package.manifest.id) \(package.manifest.version)")
