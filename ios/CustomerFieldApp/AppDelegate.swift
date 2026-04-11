import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import SSZipArchive

private let importBundlesDirectoryName = "import-bundles"
private let latestImportFilename = "latest-import.json"
private let pendingImportPointerFilename = "pending-import.json"
private let importCallbackURL = URL(string: "fieldappdemo://import-shared-job")
private let packageManifestFilename = "manifest.json"
private let magicplanPackageExtension = "magicplan"

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    window = UIWindow(frame: UIScreen.main.bounds)

    factory.startReactNative(
      withModuleName: "FieldApp",
      in: window,
      launchOptions: launchOptions
    )

    if
      let launchURL = launchOptions?[.url] as? URL,
      launchURL.isFileURL
    {
      NSLog("Field App import: received launch file URL %@", launchURL.lastPathComponent)
      if persistImportedBundle(from: launchURL) {
        DispatchQueue.main.async {
          self.notifyReactAboutPendingImport(in: application)
        }
      }
    }

    return true
  }

  func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    if url.isFileURL {
      NSLog("Field App import: opening incoming file URL %@", url.lastPathComponent)
      guard persistImportedBundle(from: url) else {
        return false
      }

      notifyReactAboutPendingImport(in: app)
      return true
    }

    return RCTLinkingManager.application(app, open: url, options: options)
  }

  func application(
    _ application: UIApplication,
    continue userActivity: NSUserActivity,
    restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void
  ) -> Bool {
    return RCTLinkingManager.application(
      application,
      continue: userActivity,
      restorationHandler: restorationHandler
    )
  }

  private func persistImportedBundle(from sourceURL: URL) -> Bool {
    let accessedSecurityScopedResource = sourceURL.startAccessingSecurityScopedResource()
    defer {
      if accessedSecurityScopedResource {
        sourceURL.stopAccessingSecurityScopedResource()
      }
    }

    guard let documentsDirectory = FileManager.default.urls(
      for: .documentDirectory,
      in: .userDomainMask
    ).first else {
      return false
    }

    let importsDirectory = documentsDirectory.appendingPathComponent(
      importBundlesDirectoryName,
      isDirectory: true
    )

    do {
      let fileManager = FileManager.default

      try fileManager.createDirectory(
        at: importsDirectory,
        withIntermediateDirectories: true,
        attributes: nil
      )

      let bundleDirectory = importsDirectory.appendingPathComponent(
        UUID().uuidString,
        isDirectory: true
      )
      try fileManager.createDirectory(
        at: bundleDirectory,
        withIntermediateDirectories: true,
        attributes: nil
      )

      guard isMagicplanPackageURL(sourceURL) else {
        NSLog(
          "Field App import failed: unsupported incoming file %@",
          sourceURL.lastPathComponent
        )
        return false
      }

      let assetFilenames = try materializePackageImport(
        from: sourceURL,
        into: bundleDirectory
      )

      try writePendingImportPointer(
        for: bundleDirectory,
        in: documentsDirectory
      )

      NSLog(
        "Field App import: prepared bundle %@ with %d asset file(s)",
        bundleDirectory.lastPathComponent,
        assetFilenames.count
      )

      return true
    } catch {
      NSLog("Field App import failed: %@", error.localizedDescription)
      return false
    }
  }

  private func materializePackageImport(
    from packageURL: URL,
    into bundleDirectory: URL
  ) throws -> [String] {
    let archiveURL = bundleDirectory.appendingPathComponent(packageURL.lastPathComponent)
    let extractedDirectory = bundleDirectory.appendingPathComponent(
      "archive-contents",
      isDirectory: true
    )

    try copyItemIfAvailable(at: packageURL, to: archiveURL)
    try FileManager.default.createDirectory(
      at: extractedDirectory,
      withIntermediateDirectories: true,
      attributes: nil
    )

    try SSZipArchive.unzipFile(
      atPath: archiveURL.path,
      toDestination: extractedDirectory.path,
      overwrite: true,
      password: nil
    )

    guard let manifestURL = resolveArchiveFile(
      named: packageManifestFilename,
      in: extractedDirectory
    ) else {
      throw NSError(
        domain: "FieldAppImport",
        code: 1002,
        userInfo: [NSLocalizedDescriptionKey: "The shared magicplan package is missing manifest.json."]
      )
    }

    let payloadData = try Data(contentsOf: manifestURL)
    let destinationPayloadURL = bundleDirectory.appendingPathComponent(latestImportFilename)
    try payloadData.write(to: destinationPayloadURL, options: .atomic)

    let assetFilenames = try extractAssetFilenames(from: payloadData)
    for filename in Set(assetFilenames) {
      guard let mediaURL = resolveArchiveFile(named: filename, in: extractedDirectory) else {
        NSLog("Field App import: package missing referenced asset %@", filename)
        continue
      }

      try copyItemIfAvailable(at: mediaURL, to: bundleDirectory.appendingPathComponent(filename))
    }

    try? FileManager.default.removeItem(at: archiveURL)
    try? FileManager.default.removeItem(at: extractedDirectory)

    return assetFilenames
  }

  private func isMagicplanPackageURL(_ fileURL: URL) -> Bool {
    fileURL.pathExtension.lowercased() == magicplanPackageExtension
  }

  private func resolveArchiveFile(
    named filename: String,
    in directoryURL: URL
  ) -> URL? {
    guard let enumerator = FileManager.default.enumerator(
      at: directoryURL,
      includingPropertiesForKeys: nil,
      options: [.skipsHiddenFiles]
    ) else {
      return nil
    }

    for case let fileURL as URL in enumerator {
      if fileURL.hasDirectoryPath {
        continue
      }

      if fileURL.lastPathComponent == filename {
        return fileURL
      }
    }

    return nil
  }

  private func extractAssetFilenames(from payloadData: Data) throws -> [String] {
    guard
      let jsonObject = try JSONSerialization.jsonObject(with: payloadData, options: []) as? [String: Any],
      let dataObject = jsonObject["data"] as? [String: Any]
    else {
      return []
    }

    let mediaFilenames =
      (dataObject["media_files"] as? [[String: Any]])?.compactMap { $0["filename"] as? String } ?? []
    let floorThumbnails = extractStructuralThumbnailFilenames(from: dataObject)

    return mediaFilenames + floorThumbnails
  }

  private func extractStructuralThumbnailFilenames(from dataObject: [String: Any]) -> [String] {
    guard
      let plan = dataObject["plan"] as? [String: Any],
      let planData = plan["plan_data"] as? [String: Any],
      let floors = planData["floors"] as? [[String: Any]]
    else {
      return []
    }

    var thumbnails: [String] = []

    for floor in floors {
      if let floorImage = floor["image"] as? String, !floorImage.isEmpty {
        thumbnails.append(floorImage)
      }

      let rooms = floor["rooms"] as? [[String: Any]] ?? []
      for room in rooms {
        if let roomImage = room["image"] as? String, !roomImage.isEmpty {
          thumbnails.append(roomImage)
        }
      }
    }

    return thumbnails
  }

  private func writePendingImportPointer(
    for bundleDirectory: URL,
    in documentsDirectory: URL
  ) throws {
    let pointerURL = documentsDirectory.appendingPathComponent(pendingImportPointerFilename)
    let metadata = [
      "bundleDirectory": bundleDirectory.path
    ]
    let pointerData = try JSONSerialization.data(withJSONObject: metadata, options: [])
    try pointerData.write(to: pointerURL, options: .atomic)
  }

  private func copyItemIfAvailable(at sourceURL: URL, to destinationURL: URL) throws {
    guard FileManager.default.fileExists(atPath: sourceURL.path) else {
      return
    }

    let accessedSecurityScopedResource = sourceURL.startAccessingSecurityScopedResource()
    defer {
      if accessedSecurityScopedResource {
        sourceURL.stopAccessingSecurityScopedResource()
      }
    }

    if FileManager.default.fileExists(atPath: destinationURL.path) {
      try FileManager.default.removeItem(at: destinationURL)
    }

    try FileManager.default.copyItem(at: sourceURL, to: destinationURL)
  }

  private func notifyReactAboutPendingImport(in application: UIApplication) {
    guard let callbackURL = importCallbackURL else {
      return
    }

    _ = RCTLinkingManager.application(
      application,
      open: callbackURL,
      options: [:]
    )
  }
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  private let metroHost = "localhost:8084"

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    let bundleURLProvider = RCTBundleURLProvider.sharedSettings()
    bundleURLProvider.jsLocation = metroHost
    bundleURLProvider.packagerScheme = "http"
    return bundleURLProvider.jsBundleURL(forBundleRoot: "index")
#else
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
