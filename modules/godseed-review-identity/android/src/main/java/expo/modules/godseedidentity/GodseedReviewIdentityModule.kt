package expo.modules.godseedidentity

import android.os.Process
import android.system.ErrnoException
import android.system.Os
import android.system.OsConstants
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/** Fixed review package, no caller-supplied paths, no database or directory creation. */
class GodseedReviewIdentityModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GodseedReviewIdentity")
    Function("prove") {
      val context = appContext.reactContext ?: return@Function null
      val info = context.applicationInfo
      val proof = ReviewIdentity.prove(
        context.packageName, info.uid, Process.myUid(), info.dataDir,
        { path, follow ->
          try {
            val value = if (follow) Os.stat(path) else Os.lstat(path)
            Identity(value.st_dev, value.st_ino, value.st_uid, OsConstants.S_ISDIR(value.st_mode))
          } catch (error: ErrnoException) {
            if (error.errno == OsConstants.ENOENT) null else throw error
          }
        },
        { path -> File(path).canonicalPath }
      )
      proof?.let { mapOf("canonicalRoot" to it.canonicalRoot, "sqliteState" to it.sqliteState) }
    }
  }
}
