package expo.modules.godseedidentity
import java.nio.file.Files
import java.nio.file.LinkOption
import java.nio.file.NoSuchFileException
import java.nio.file.Path
import java.util.concurrent.CountDownLatch
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread

fun main() {
  val tmp = Files.createTempDirectory("identity-review-")
  val parent = Files.createDirectory(tmp.resolve("parent"))
  val root = Files.createDirectory(parent.resolve("files"))
  val alias = Files.createSymbolicLink(tmp.resolve("alias"),parent)
  val d = "/data/data/${ReviewIdentity.PACKAGE}"
  val u = "/data/user/0/${ReviewIdentity.PACKAGE}"
  val uid = 10209
  fun path(p:String):Path = when { p==d || p.startsWith("$d/") -> parent.resolve(p.removePrefix(d).trimStart('/')); p==u || p.startsWith("$u/") -> alias.resolve(p.removePrefix(u).trimStart('/')); else -> error("unknown path") }
  fun stat(p:String,f:Boolean):Identity? = try {
    val options = if(f) emptyArray() else arrayOf(LinkOption.NOFOLLOW_LINKS)
    val a=Files.readAttributes(path(p),"unix:dev,ino,isDirectory",*options)
    Identity((a["dev"] as Number).toLong(),(a["ino"] as Number).toLong(),uid,a["isDirectory"] as Boolean)
  } catch(e:NoSuchFileException){null}
  fun canonical(p:String):String { val a=path(p).toFile().canonicalFile.toPath(); return if(a.startsWith(parent)) "$d/${parent.relativize(a)}" else "foreign" }
  fun observe()=ReviewIdentity.observe(ReviewIdentity.PACKAGE,uid,uid,u,::stat,::canonical)
  var count=0
  fun verify(name:String,ok:Boolean){check(ok){name};count++;println("PASS $name")}
  try {
    val s=ReviewIdentitySession()
    verify("initial absent",s.prove(::observe)==Proof("$d/files","absent"))
    val sql=Files.createDirectory(root.resolve("SQLite"))
    verify("legitimate child creation",s.prove(::observe)==Proof("$d/files","directory"))
    verify("stable child",s.prove(::observe)!=null)
    val before=stat("$d/files/SQLite",false)
    Files.move(sql,root.resolve("old"));Files.createDirectory(sql)
    verify("same path different inode denies",stat("$d/files/SQLite",false)!=before && s.prove(::observe)==null)
    Files.delete(sql);Files.move(root.resolve("old"),sql)
    verify("restored inode stays denied",s.prove(::observe)==null)
    val s2=ReviewIdentitySession()
    verify("second session binds root",s2.prove(::observe)!=null)
    Files.move(root,parent.resolve("old-files"));Files.createDirectory(root);Files.createDirectory(root.resolve("SQLite"))
    verify("root replacement denied",s2.prove(::observe)==null)
    val s3=ReviewIdentitySession()
    verify("fresh session binds new root",s3.prove(::observe)!=null)
    val entered=CountDownLatch(1);val release=CountDownLatch(1);val attempted=CountDownLatch(1)
    val calls=AtomicInteger(0);val denied=AtomicInteger(0)
    val t1=thread { if(s3.prove { entered.countDown();release.await();null }==null)denied.incrementAndGet() }
    entered.await()
    val t2=thread { attempted.countDown();if(s3.prove{calls.incrementAndGet();observe()}==null)denied.incrementAndGet() }
    attempted.await();release.countDown();t1.join();t2.join()
    verify("concurrent denial serializes",denied.get()==2)
    verify("blocked observer never invoked after loss",calls.get()==0)
    verify("later valid proof stays denied",s3.prove(::observe)==null)
    println("$count/$count independent JVM checks passed; not Android")
  } finally {tmp.toFile().deleteRecursively()}
}
