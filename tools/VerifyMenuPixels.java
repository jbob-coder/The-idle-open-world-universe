import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.nio.file.*;
import java.util.*;
import java.util.zip.*;

class VerifyMenuPixels {
    public static void main(String[] args) throws Exception {
        BufferedImage original = ImageIO.read(Path.of(args[0]).toFile());
        if (original == null) throw new IllegalStateException("Cannot decode original menu PNG");
        int w = original.getWidth(), h = original.getHeight();
        int[] expected = original.getRGB(0, 0, w, h, null, 0, w);
        List<String> hits = new ArrayList<>();
        try (ZipFile apk = new ZipFile(args[1])) {
            var entries = apk.entries();
            while (entries.hasMoreElements()) {
                var entry = entries.nextElement();
                if (!entry.getName().toLowerCase(Locale.ROOT).endsWith(".png")) continue;
                try (var input = apk.getInputStream(entry)) {
                    BufferedImage candidate = ImageIO.read(input);
                    if (candidate != null && candidate.getWidth() == w && candidate.getHeight() == h
                        && Arrays.equals(expected, candidate.getRGB(0, 0, w, h, null, 0, w))) hits.add(entry.getName());
                } catch (java.io.IOException ignored) { }
            }
        }
        if (hits.isEmpty()) throw new IllegalStateException("Original menu PNG pixels absent from APK");
        Files.writeString(Path.of(args[2]), String.join(", ", hits));
    }
}
