import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.Comparator;
import static java.nio.file.LinkOption.NOFOLLOW_LINKS;

/** Local filesystem characterization of the root-only proof; not Android code. */
public final class CheckCanonicalStorage {
    record Inputs(Path doc, Path sdkRoot, Path trusted) {}
    @FunctionalInterface interface Setup { Inputs create(Path temp) throws IOException; }
    record Case(String name, Setup setup, boolean rootOnlyExpected, boolean strongerExpected) {}

    // Model of the coordinator's proposed parent-exists + native canonicalPath
    // equality checks after lexical allowlisting (fixture paths replace Android roots).
    static boolean rootOnly(Inputs i) {
        try {
            for (Path p : new Path[]{i.doc(), i.sdkRoot()}) {
                if (!Files.isDirectory(p.getParent()) ||
                    !p.toFile().getCanonicalPath().equals(i.sdkRoot().toString())) return false;
            }
            return true;
        } catch (IOException | SecurityException e) { return false; }
    }

    // Proposed acceptance criteria, not a shipping resolver or authority grant.
    // A missing direct SQLite child is valid and must not be created by inspection.
    static boolean stronger(Inputs i) {
        try {
            if (!rootOnly(i)) return false;
            Path trusted = i.trusted().toRealPath();
            if (!Files.isDirectory(trusted, NOFOLLOW_LINKS) ||
                !Files.isDirectory(i.doc()) || !Files.isDirectory(i.sdkRoot()) ||
                !Files.isSameFile(i.doc(), trusted) || !Files.isSameFile(i.sdkRoot(), trusted) ||
                !trusted.equals(i.sdkRoot().toRealPath())) return false;
            Path child = trusted.resolve("SQLite");
            BasicFileAttributes attrs;
            try { attrs = Files.readAttributes(child, BasicFileAttributes.class, NOFOLLOW_LINKS); }
            catch (NoSuchFileException e) {
                // Fresh absence is permitted; production must recheck under the proper lock.
                return Files.isSameFile(i.doc(), trusted) && Files.isSameFile(i.sdkRoot(), trusted);
            }
            return attrs.isDirectory() && !attrs.isSymbolicLink() && child.toRealPath().equals(child) &&
                Files.isSameFile(i.doc().resolve("SQLite"), child) &&
                Files.isSameFile(i.sdkRoot().resolve("SQLite"), child);
        } catch (IOException | SecurityException e) { return false; }
    }

    static Path root(Path t) throws IOException { return Files.createDirectories(t.resolve("data-alias/pkg/files")); }
    static Path alias(Path t, Path root) throws IOException {
        Path p = Files.createDirectories(t.resolve("user-zero/pkg")).resolve("files");
        return Files.createSymbolicLink(p, root);
    }
    static Inputs pair(Path t, Path root) throws IOException { return new Inputs(alias(t, root), root, root); }
    static void clean(Path t) throws IOException {
        try (var paths = Files.walk(t)) {
            for (Path p : paths.sorted(Comparator.reverseOrder()).toList()) Files.deleteIfExists(p);
        }
    }
    public static void main(String[] args) throws IOException {
        Case[] cases = {
            new Case("matching existing directory", t -> { Path r=root(t); Files.createDirectory(r.resolve("SQLite")); return new Inputs(r,r,r); },true,true),
            new Case("physical root alias", t -> { Path r=root(t); Files.createDirectory(r.resolve("SQLite")); return pair(t,r); },true,true),
            new Case("fresh missing SQLite child", t -> pair(t,root(t)),true,true),
            new Case("distinct lookalike root", t -> { Path r=root(t); Path d=Files.createDirectories(t.resolve("user-zero/pkg/files")); return new Inputs(d,r,r); },false,false),
            new Case("missing document root with existing parent", t -> { Path r=Files.createDirectories(t.resolve("data-alias/pkg")).resolve("files"); return new Inputs(r,r,r); },true,false),
            new Case("regular file at document root", t -> { Path r=Files.createFile(Files.createDirectories(t.resolve("data-alias/pkg")).resolve("files")); return pair(t,r); },true,false),
            new Case("SQLite child is regular file", t -> { Path r=root(t); Files.createFile(r.resolve("SQLite")); return pair(t,r); },true,false),
            new Case("SQLite symlink escapes trusted root", t -> { Path r=root(t); Path f=Files.createDirectories(t.resolve("foreign/SQLite")); Files.createSymbolicLink(r.resolve("SQLite"),f); return pair(t,r); },true,false),
            new Case("dangling SQLite symlink", t -> { Path r=root(t); Files.createSymbolicLink(r.resolve("SQLite"),t.resolve("not-created")); return pair(t,r); },true,false),
            new Case("trusted native context disagrees", t -> { Path r=root(t); Path f=Files.createDirectories(t.resolve("foreign/files")); return new Inputs(alias(t,r),r,f); },true,false)
        };
        int observed=0, baselineSafe=0, strongerSafe=0;
        for (Case c : cases) {
            Path t=Files.createTempDirectory("godseed-canonical-");
            try {
                Inputs i=c.setup().create(t);
                boolean before=rootOnly(i), after=stronger(i);
                if (before==c.rootOnlyExpected() && after==c.strongerExpected()) observed++;
                else throw new AssertionError(c.name()+": unexpected outcome "+before+" / "+after);
                if (before==c.strongerExpected()) baselineSafe++;
                if (after==c.strongerExpected()) strongerSafe++;
                if (c.name().equals("fresh missing SQLite child") && Files.exists(i.sdkRoot().resolve("SQLite"), NOFOLLOW_LINKS))
                    throw new AssertionError("inspection created a child");
                System.out.printf("%-46s root-only=%-5s stronger=%-5s%n",c.name(),before,after);
            } finally { clean(t); }
        }
        System.out.printf("Observed %d/%d; expected safety outcomes: root-only %d/%d; stronger %d/%d%n",observed,cases.length,baselineSafe,cases.length,strongerSafe,cases.length);
    }
}
