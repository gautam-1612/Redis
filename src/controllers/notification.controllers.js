import { publishNotification } from "../subscribers/notification.subscriber.js"

export const publishNotificationController = async(req, res, next) => {
    try{

        const {title, message} = req.body

        if(!title || !message){
            return res.status(400).json({
                success: false,
                message: "Title and message are required"
            })
        }

        const notification = {
            id: Date.now().toString(),
            title,
            message,
            createdAt: new Date().toISOString()
        }

        // publishing notification to redis channel
        await publishNotification(notification)

        res.status(201).json({
            success: true,
            message: "Notification published successfully",
            data: notification.id
        })

    }catch(error){
        next(error)
    }
}