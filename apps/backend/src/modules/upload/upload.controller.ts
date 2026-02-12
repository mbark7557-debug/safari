import { Request, Response } from 'express';
import prisma from '../../lib/prisma';
import fs from 'fs';
import path from 'path';

export const uploadProfilePicture = async (req: Request, res: Response) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }

    const userId = req.user?.id;
    if (!userId) {
        // Backup cleanup if auth fails late (shouldn't happen due to middleware)
        fs.unlinkSync(req.file.path);
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const newFilePath = req.file.path;
    // URL to be stored in DB (relative to server root for static serving)
    // We store it as /uploads/profile-pictures/filename.ext
    const newRelativePath = `/uploads/profile-pictures/${req.file.filename}`;

    try {
        // 1. Get current user to find old image
        const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { profilePicture: true }
        });

        if (!currentUser) {
            throw new Error('User not found');
        }

        // 2. Update DB with new image URL
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { profilePicture: newRelativePath }
        });

        // 3. Safe Deletion: Only delete old image AFTER successful DB update
        if (currentUser.profilePicture) {
            // Convert URL path back to file system path
            // Stored: /uploads/profile-pictures/xyz.jpg
            // Needed: absolute path or relative to cwd

            // Remove leading slash if present to join correctly
            const relativeFilePath = currentUser.profilePicture.startsWith('/')
                ? currentUser.profilePicture.substring(1)
                : currentUser.profilePicture;

            const oldAbsolutePath = path.resolve(process.cwd(), relativeFilePath);

            // Check if file exists and is indeed a file before deleting
            // We verify it's inside the uploads directory to prevent accidental deletion of other files
            if (fs.existsSync(oldAbsolutePath) && relativeFilePath.startsWith('uploads')) {
                try {
                    fs.unlinkSync(oldAbsolutePath);
                    console.log(`Deleted old profile picture: ${oldAbsolutePath}`);
                } catch (err) {
                    console.error('Failed to delete old image (non-critical):', err);
                }
            }
        }

        return res.json({
            success: true,
            message: 'Profile picture updated successfully',
            data: {
                profilePicture: updatedUser.profilePicture
            }
        });

    } catch (error) {
        console.error('Upload failed:', error);

        // 4. Cleanup: If anything failed (DB update, etc), delete the NEW file
        // This ensures we don't have orphaned files from failed uploads
        if (fs.existsSync(newFilePath)) {
            try {
                fs.unlinkSync(newFilePath);
                console.log(`Cleaned up orphaned file: ${newFilePath}`);
            } catch (cleanupErr) {
                console.error('Failed to cleanup orphaned file:', cleanupErr);
            }
        }

        return res.status(500).json({ message: 'Failed to update profile picture' });
    }
};
