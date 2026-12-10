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
  val temp = Files.createTempDirectory("gs-identity-")
  val real = temp.resolve("real").createDirectory()
  val root = real.resolve("files").createDirectory()
  val alias = temp.resolve("alias")
  Files.createSymbolicLink(alias, real)
  val u = "/data/user/0/${ReviewIdentity.PACKAGE}"
  val d = "/data/data/${ReviewIdentity.PACKAGE}"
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
  fun prove(pkg: String = ReviewIdentity.PACKAGE, appUid: Int = uid, processUid: Int = uid, dataDir: String = u,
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
    checkCase("wrong process uid", prove(processUid = uid + 1) == null)
    checkCase("wrong data directory", prove(dataDir = "/data/user/10/${ReviewIdentity.PACKAGE}") == null)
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
    println("$count/$count JVM filesystem/model cases passed; NOT Android SDK execution")
  } finally { temp.deleteRecursively() }
}
