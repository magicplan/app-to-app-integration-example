#import <Foundation/Foundation.h>
#import <React/RCTBridgeModule.h>

static NSString * const CustomerFieldPendingImportPointerFilename = @"pending-import.json";
static NSString * const CustomerFieldLatestImportFilename = @"latest-import.json";

@interface SharedImportModule : NSObject <RCTBridgeModule>
@end

@implementation SharedImportModule

RCT_EXPORT_MODULE();

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (NSURL *)documentsDirectoryURL
{
  NSArray<NSURL *> *documentURLs = [[NSFileManager defaultManager]
      URLsForDirectory:NSDocumentDirectory
             inDomains:NSUserDomainMask];

  return documentURLs.firstObject;
}

- (NSURL *)pendingImportURL
{
  NSURL *pendingImportDirectoryURL = [self pendingImportDirectoryURL];
  if (pendingImportDirectoryURL == nil) {
    return nil;
  }

  return [pendingImportDirectoryURL URLByAppendingPathComponent:CustomerFieldLatestImportFilename];
}

- (NSURL *)pendingImportDirectoryURL
{
  NSURL *pointerURL = [self pendingImportPointerURL];
  if (pointerURL == nil || ![[NSFileManager defaultManager] fileExistsAtPath:pointerURL.path]) {
    return nil;
  }

  NSData *pointerData = [NSData dataWithContentsOfURL:pointerURL];
  if (pointerData == nil) {
    return nil;
  }

  NSDictionary *pointerPayload = [NSJSONSerialization JSONObjectWithData:pointerData
                                                                 options:0
                                                                   error:nil];
  NSString *bundleDirectoryPath = [pointerPayload isKindOfClass:[NSDictionary class]]
    ? pointerPayload[@"bundleDirectory"]
    : nil;
  if (bundleDirectoryPath.length == 0) {
    return nil;
  }

  return [NSURL fileURLWithPath:bundleDirectoryPath isDirectory:YES];
}

- (NSURL *)pendingImportPointerURL
{
  NSURL *documentsDirectoryURL = [self documentsDirectoryURL];
  if (documentsDirectoryURL == nil) {
    return nil;
  }

  return [documentsDirectoryURL URLByAppendingPathComponent:CustomerFieldPendingImportPointerFilename];
}

RCT_REMAP_METHOD(getPendingImport,
                 getPendingImportWithResolver:(RCTPromiseResolveBlock)resolve
                 rejecter:(RCTPromiseRejectBlock)reject)
{
  NSURL *fileURL = [self pendingImportURL];
  if (fileURL == nil) {
    resolve(nil);
    return;
  }

  if (![[NSFileManager defaultManager] fileExistsAtPath:fileURL.path]) {
    resolve(nil);
    return;
  }

  NSError *error = nil;
  NSString *payload = [NSString stringWithContentsOfURL:fileURL
                                               encoding:NSUTF8StringEncoding
                                                  error:&error];
  if (payload == nil) {
    reject(@"shared_import_read_failed",
           @"The shared magicplan package could not be read.",
           error);
    return;
  }

  NSURL *directoryURL = [self pendingImportDirectoryURL];
  NSArray<NSURL *> *fileURLs = directoryURL == nil
    ? @[]
    : [[NSFileManager defaultManager] contentsOfDirectoryAtURL:directoryURL
                                   includingPropertiesForKeys:nil
                                                      options:0
                                                        error:nil];
  NSMutableArray<NSString *> *filenames = [NSMutableArray array];
  for (NSURL *itemURL in fileURLs) {
    if (![itemURL.lastPathComponent isEqualToString:CustomerFieldLatestImportFilename]) {
      [filenames addObject:itemURL.lastPathComponent];
    }
  }

  resolve(@{
    @"payload": payload,
    @"bundleDirectory": directoryURL.path ?: [NSNull null],
    @"filenames": filenames,
  });
}

RCT_REMAP_METHOD(clearPendingImport,
                 clearPendingImportWithResolver:(RCTPromiseResolveBlock)resolve
                 rejecter:(RCTPromiseRejectBlock)reject)
{
  NSURL *pointerURL = [self pendingImportPointerURL];
  if (pointerURL == nil || ![[NSFileManager defaultManager] fileExistsAtPath:pointerURL.path]) {
    resolve(nil);
    return;
  }

  NSError *error = nil;
  BOOL success = [[NSFileManager defaultManager] removeItemAtURL:pointerURL error:&error];
  if (!success && error != nil) {
    reject(@"shared_import_delete_failed",
           @"The pending import marker could not be cleared.",
           error);
    return;
  }

  resolve(nil);
}

@end
