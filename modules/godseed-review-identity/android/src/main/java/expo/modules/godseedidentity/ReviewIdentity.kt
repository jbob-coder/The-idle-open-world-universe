package expo.modules.godseedidentity

/** Pure decision core. Null means missing (ENOENT) only; every other error denies. */
internal data class Identity(val device: Long, val inode: Long, val uid: Int, val directory: Boolean)
internal data class Proof(val canonicalRoot: String, val sqliteState: String)
internal data class Observation(val proof: Proof, val root: Identity, val parent: Identity, val sqlite: Identity?)

/** In-process authority lifetime. Never exports device or inode values. */
internal class ReviewIdentitySession {
  private var bound: Observation? = null
  private var lost = false

  @Synchronized
  fun prove(observe: () -> Observation?): Proof? {
    if (lost) return null
    val current = try { observe() } catch (_: Exception) { null }
    val prior = bound
    if (current == null || prior != null && (
        current.proof.canonicalRoot != prior.proof.canonicalRoot ||
        current.root != prior.root || current.parent != prior.parent ||
        prior.sqlite != null && current.sqlite != prior.sqlite)) {
      lost = true
      return null
    }
    // Only absent -> first verified owned directory may bind a new child.
    // The existing caller's exclusive lock still controls actual creation.
    bound = current
    return current.proof
  }
}

internal object ReviewIdentity {
  const val PACKAGE = "com.godseed.p02review"
  const val SKELETON_PACKAGE = "com.godseed.skeletonreview"

  fun prove(
    packageName: String, appUid: Int, processUid: Int, dataDir: String,
    stat: (String, Boolean) -> Identity?, canonical: (String) -> String
  ): Proof? = observe(packageName, appUid, processUid, dataDir, stat, canonical)?.proof

  fun observe(
    packageName: String, appUid: Int, processUid: Int, dataDir: String,
    stat: (String, Boolean) -> Identity?, canonical: (String) -> String
  ): Observation? = try {
    verify(packageName, appUid, processUid, dataDir, stat, canonical)
  } catch (_: Exception) { null }

  private fun verify(
    packageName: String, appUid: Int, processUid: Int, dataDir: String,
    stat: (String, Boolean) -> Identity?, canonical: (String) -> String
  ): Observation? {
    if (packageName !in listOf(PACKAGE, SKELETON_PACKAGE) || appUid < 10000 || appUid != processUid) return null
    val roots = listOf("/data/user/0/$packageName/files", "/data/data/$packageName/files")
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
    return Observation(Proof(chosen, state), rootId, parentId, childIds.first())
  }
}
