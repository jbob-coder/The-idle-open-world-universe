package expo.modules.godseedidentity

/** Pure decision core. Null means missing (ENOENT) only; every other error denies. */
internal data class Identity(val device: Long, val inode: Long, val uid: Int, val directory: Boolean)
internal data class Proof(val canonicalRoot: String, val sqliteState: String)
internal object ReviewIdentity {
  const val PACKAGE = "com.godseed.p02review"
  private val roots = listOf("/data/user/0/$PACKAGE/files", "/data/data/$PACKAGE/files")

  fun prove(
    packageName: String, appUid: Int, processUid: Int, dataDir: String,
    stat: (String, Boolean) -> Identity?, canonical: (String) -> String
  ): Proof? = try {
    verify(packageName, appUid, processUid, dataDir, stat, canonical)
  } catch (_: Exception) { null }

  private fun verify(
    packageName: String, appUid: Int, processUid: Int, dataDir: String,
    stat: (String, Boolean) -> Identity?, canonical: (String) -> String
  ): Proof? {
    if (packageName != PACKAGE || appUid < 10000 || appUid != processUid) return null
    val contextRoot = "$dataDir/files"
    if (contextRoot !in roots) return null
    val chosen = canonical(contextRoot)
    if (chosen !in roots) return null
    fun owned(path: String, follow: Boolean): Identity? {
      val id = stat(path, follow) ?: return null
      check(id.directory && id.uid == appUid)
      return id
    }
    val rootId = owned(chosen, true) ?: return null
    val parentId = owned(chosen.substringBeforeLast('/'), true) ?: return null
    for (root in roots) {
      if (owned(root, true) != rootId || owned(root.substringBeforeLast('/'), true) != parentId) return null
      if (canonical(root) != chosen) return null
    }
    // No SQLite directory is created. A missing child is allowed only when
    // both aliases report ENOENT. An existing child must be a real owned dir,
    // not a symlink or a foreign filesystem identity.
    val children = roots.map { "$it/SQLite" }
    val childIds = children.map { owned(it, false) }
    val state = if (childIds.all { it == null }) "absent" else {
      val expected = childIds.first() ?: return null
      if (childIds.any { it != expected }) return null
      for (path in children) {
        if (owned(path, true) != expected || canonical(path) != "$chosen/SQLite") return null
      }
      "directory"
    }
    // Detect a changed parent/root during this observation. No claim of an
    // atomic filesystem lease: caller must reverify and keep existing locks.
    for (root in roots) {
      if (owned(root, true) != rootId || owned(root.substringBeforeLast('/'), true) != parentId || canonical(root) != chosen) return null
    }
    if (children.map { owned(it, false) } != childIds) return null
    return Proof(chosen, state)
  }
}
