package expo.modules.godseedidentity

import java.nio.file.Files
import java.nio.file.LinkOption
import java.nio.file.Path
import java.nio.file.attribute.BasicFileAttributes
import kotlin.io.path.createDirectory
import kotlin.io.path.deleteRecursively
import kotlin.io.path.ExperimentalPathApi

@OptIn(ExperimentalPathApi::class)
fun main() {
  for (packageName in listOf(ReviewIdentity.PACKAGE, ReviewIdentity.SKELETON_PACKAGE)) runIdentityTests(packageName)
}

@OptIn(ExperimentalPathApi::class)
fun runIdentityTests(packageName: String) {
  val temp = Files.createTempDirectory("gs-identity-")
  val real = temp.resolve("real").createDirectory()
  val root = real.resolve("files").createDirectory()
  val alias = temp.resolve("alias")
  Files.createSymbolicLink(alias, real)
  val u = "/data/user/0/${packageName}"
  val d = "/data/data/${packageName}"
  val uid = 10209
  fun path(p: String): Path = when {
    p == u || p.startsWith("$u/") -> alias.resolve(p.removePrefix(u).trimStart('/'))
    p == d || p.startsWith("$d/") -> real.resolve(p.removePrefix(d).trimStart('/'))
    else -> error("unapproved fixture path")
  }
  fun stat(p: String, follow: Boolean): Identity? {
    val options = if (follow) emptyArray() else arrayOf(LinkOption.NOFOLLOW_LINKS)
    return try {
      val a = Files.readAttributes(path(p), "unix:dev,ino,isDirectory", *options)
      Identity((a["dev"] as Number).toLong(), (a["ino"] as Number).toLong(), uid, a["isDirectory"] as Boolean)
    } catch (_: java.nio.file.NoSuchFileException) { null }
  }
  fun canonical(p: String): String {
    val actual = path(p).toFile().canonicalFile.toPath()
    return if (actual.startsWith(real)) d + "/" + real.relativize(actual).toString() else "foreign"
  }
  fun prove(pkg: String = packageName, appUid: Int = uid, processUid: Int = uid, dataDir: String = u,
            probe: (String, Boolean) -> Identity? = ::stat, canon: (String) -> String = ::canonical) =
    ReviewIdentity.prove(pkg, appUid, processUid, dataDir, probe, canon)
  var count = 0
  fun checkCase(name: String, ok: Boolean) { check(ok) { name }; count++; println("PASS $name") }
  try {
    checkCase("alias and absent child", prove() == Proof("$d/files", "absent"))
    checkCase("no directory creation", !Files.exists(root.resolve("SQLite")))
    val sql = root.resolve("SQLite").createDirectory()
    checkCase("alias and existing real child", prove() == Proof("$d/files", "directory"))
    checkCase("wrong package", prove(pkg = "com.godseed.preview") == null)
    checkCase("cross-review package", prove(pkg = if (packageName == ReviewIdentity.PACKAGE) ReviewIdentity.SKELETON_PACKAGE else ReviewIdentity.PACKAGE) == null)
    checkCase("wrong process uid", prove(processUid = uid + 1) == null)
    checkCase("wrong data directory", prove(dataDir = "/data/user/10/${packageName}") == null)
    checkCase("foreign uid", prove(probe = { p, f -> stat(p, f)?.copy(uid = uid + 1) }) == null)
    checkCase("distinct inode", prove(probe = { p, f -> stat(p, f)?.let { if (p == "$u/files") it.copy(inode = it.inode + 1) else it } }) == null)
    checkCase("native error", prove(probe = { _, _ -> error("denied") }) == null)
    checkCase("canonical disagreement", prove(canon = { if (it == "$u/files") "$u/files" else canonical(it) }) == null)
    Files.delete(sql)
    val elsewhere = temp.resolve("elsewhere").createDirectory()
    Files.createSymbolicLink(sql, elsewhere)
    checkCase("child symlink escape", prove() == null)
    Files.delete(sql)
    Files.writeString(sql, "fixture")
    checkCase("child regular file", prove() == null)
    Files.delete(sql)
    var reads = 0
    checkCase("changed root during proof", prove(probe = { p, f -> stat(p, f)?.let { if (p == "$u/files" && ++reads > 1) it.copy(inode = it.inode + 1) else it } }) == null)
    checkCase("one child absent, other present", prove(probe = { p, f -> if (p == "$u/files/SQLite") Identity(1, 2, uid, true) else stat(p, f) }) == null)
    fun observe(probe: (String, Boolean) -> Identity? = ::stat) =
      ReviewIdentity.observe(packageName, uid, uid, u, probe, ::canonical)
    val session = ReviewIdentitySession()
    checkCase("session initial absent", session.prove { observe() } == Proof("$d/files", "absent"))
    checkCase("session stable absent", session.prove { observe() } == Proof("$d/files", "absent"))
    Files.createDirectory(sql)
    checkCase("session legitimate absent-to-directory", session.prove { observe() } == Proof("$d/files", "directory"))
    checkCase("session stable child", session.prove { observe() } == Proof("$d/files", "directory"))
    val previousChild = stat("$d/files/SQLite", false)
    Files.move(sql, root.resolve("old-SQLite"))
    Files.createDirectory(sql)
    checkCase("same-path child replaced", stat("$d/files/SQLite", false) != previousChild && session.prove { observe() } == null)
    Files.delete(sql)
    Files.move(root.resolve("old-SQLite"), sql)
    checkCase("restored child cannot clear denial", session.prove { observe() } == null)
    val childRemoval = ReviewIdentitySession()
    checkCase("session binds existing child", childRemoval.prove { observe() } != null)
    Files.move(sql, root.resolve("old-SQLite"))
    checkCase("bound child disappears", childRemoval.prove { observe() } == null)
    Files.move(root.resolve("old-SQLite"), sql)
    val rootReplacement = ReviewIdentitySession()
    checkCase("session binds existing root", rootReplacement.prove { observe() } != null)
    val previousRoot = stat("$d/files", true)
    Files.move(root, real.resolve("old-files"))
    Files.createDirectory(root)
    Files.createDirectory(root.resolve("SQLite"))
    checkCase("same-path root replaced", stat("$d/files", true) != previousRoot && rootReplacement.prove { observe() } == null)
    val denied = ReviewIdentitySession()
    checkCase("initial failed proof", denied.prove { null } == null)
    checkCase("initial failure sticky", denied.prove { observe() } == null)
    val parentChange = ReviewIdentitySession()
    checkCase("session binds parent", parentChange.prove { observe() } != null)
    checkCase("changed parent identity", parentChange.prove { observe { p, f -> stat(p, f)?.let { if (p == u || p == d) it.copy(inode = it.inode + 1) else it } } } == null)
    val failure = ReviewIdentitySession()
    checkCase("native observation throws", failure.prove { error("denied") } == null)
    checkCase("exception failure sticky", failure.prove { observe() } == null)
    println("$packageName: $count/$count JVM filesystem/model cases passed; NOT Android SDK execution")
  } finally { temp.deleteRecursively() }
}
