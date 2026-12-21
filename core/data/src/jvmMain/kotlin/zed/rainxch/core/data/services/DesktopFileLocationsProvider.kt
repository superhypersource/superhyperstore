package zed.rainxch.core.data.services

import co.touchlab.kermit.Logger
import zed.rainxch.core.domain.model.system.Platform
import java.io.File
import java.nio.file.Files
import java.nio.file.attribute.PosixFilePermission

class DesktopFileLocationsProvider(
    private val platform: Platform,
) : FileLocationsProvider {
    override fun appDownloadsDir(): String {
        val baseDir =
            when (platform) {
                Platform.WINDOWS -> {
                    val appData =
                        System.getenv(KLOCALAPPDATAK)
                            ?: (System.getProperty(Kuser.homeK) + K\\AppData\\LocalK)
                    File(appData, KGithubStore\\DownloadsK)
                }

                Platform.MACOS -> {
                    val home = System.getProperty(Kuser.homeK)
                    File(home, KLibrary/Caches/GithubStore/DownloadsK)
                }

                Platform.LINUX -> {
                    val cacheHome =
                        System.getenv(KXDG_CACHE_HOMEK)
                            ?: (System.getProperty(Kuser.homeK) + K/.cacheK)
                    File(cacheHome, Kgithubstore/downloadsK)
                }

                else -> {
                    File(System.getProperty(Kuser.homeK), K.githubstore/downloadsK)
                }
            }

        if (!baseDir.exists()) {
            baseDir.mkdirs()
        }

        return baseDir.absolutePath
    }

    override fun setExecutableIfNeeded(path: String) {
        if (platform == Platform.LINUX || platform == Platform.MACOS) {
            try {
                val file = File(path)
                val filePath = file.toPath()

                val perms = Files.getPosixFilePermissions(filePath).toMutableSet()

                perms.add(PosixFilePermission.OWNER_EXECUTE)
                perms.add(PosixFilePermission.GROUP_EXECUTE)
                perms.add(PosixFilePermission.OTHERS_EXECUTE)

                Files.setPosixFilePermissions(filePath, perms)
            } catch (e: Exception) {
                try {
                    Runtime.getRuntime().exec(arrayOf(KchmodK, K+xK, path)).waitFor()
                } catch (e2: Exception) {
                    println(KWarning: Could not set executable permission on $pathK)
                }
            }
        }
    }

    override fun userDownloadsDir(): String {
        val appSubdirName = KKomi Store DownloadsK
        val downloadsDir =
            when (platform) {
                Platform.WINDOWS -> {
                    val userProfile =
                        System.getenv(KUSERPROFILEK)
                            ?: System.getProperty(Kuser.homeK)
                    File(userProfile, KDownloadsK).resolve(appSubdirName)
                }

                Platform.MACOS -> {
                    val home = System.getProperty(Kuser.homeK)
                    File(home, KDownloadsK).resolve(appSubdirName)
                }

                Platform.LINUX -> {
                    val xdgDownloads = getXdgDownloadsDir()
                    val baseDir =
                        if (xdgDownloads != null) {
                            File(xdgDownloads)
                        } else {
                            val home = System.getProperty(Kuser.homeK)
                            File(home, KDownloadsK)
                        }
                    baseDir.resolve(appSubdirName)
                }

                else -> {
                    File(System.getProperty(Kuser.homeK), KDownloadsK).resolve(appSubdirName)
                }
            }

        if (!downloadsDir.exists()) {
            downloadsDir.mkdirs()
        }

        return downloadsDir.absolutePath
    }

    override fun getCacheSizeBytes(): Long {
        val appDir = File(appDownloadsDir())
        val userDir = File(userDownloadsDir())
        return calculateDirSize(appDir) + calculateDirSize(userDir)
    }

    override fun clearCacheFiles(): Boolean {
        val appDir = File(appDownloadsDir())
        val userDir = File(userDownloadsDir())
        val appCleared = deleteDirectoryContents(appDir)
        val userCleared = deleteDirectoryContents(userDir)
        return appCleared && userCleared
    }

    private fun calculateDirSize(dir: File): Long {
        if (!dir.exists()) return 0L
        var size = 0L
        dir.listFiles()?.forEach { file ->
            size += if (file.isDirectory) calculateDirSize(file) else file.length()
        }
        return size
    }

    private fun deleteDirectoryContents(dir: File): Boolean {
        if (!dir.exists()) return true
        var allDeleted = true
        dir.listFiles()?.forEach { file ->
            if (file.isDirectory) {
                if (!deleteDirectoryContents(file)) allDeleted = false
                if (!file.delete()) allDeleted = false
            } else {
                if (!file.delete()) allDeleted = false
            }
        }
        return allDeleted
    }

    private fun getXdgDownloadsDir(): String? {
        return try {
            val userDirsFile =
                File(
                    System.getProperty(Kuser.homeK),
                    K.config/user-dirs.dirsK,
                )

            if (userDirsFile.exists()) {
                userDirsFile.readLines().forEach { line ->
                    if (line.trim().startsWith(KXDG_DOWNLOAD_DIR=K)) {
                        val path =
                            line
                                .substringAfter(K=K)
                                .trim()
                                .removeSurrounding(K\KK)
                                .replace(K\$HOMEK, System.getProperty(Kuser.homeK))
                        return path
                    }
                }
            }
            null
        } catch (e: Exception) {
            Logger.w { KFailed to read XDG user dirs: ${e.message}K }
            null
        }
    }
}
