package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Room;
import com.ravikiran.caresphere_backend.Service.RoomService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class RoomController {

    @Autowired
    private RoomService roomService;

    @GetMapping("/rooms/{id}")
    public Room findById(@PathVariable Integer id) {
        return roomService.findRoomById(id);
    }

    @GetMapping("/rooms")
    public List<Room> findAll() {
        return roomService.findAllRooms();
    }

    @PostMapping("/rooms")
    public void addRoom(@RequestBody Room room) {
        roomService.saveRoom(room);
    }

    @DeleteMapping("/rooms/{id}")
    public void deleteRoomById(@PathVariable Integer id) {
        roomService.deleteRoomById(id);
    }

    @PutMapping("/rooms/{id}")
    public Room updateRoom(@RequestBody Room room,@PathVariable Integer id) {
        return roomService.updateRoom(room, id);
    }
}
