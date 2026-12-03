package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Room;
import com.ravikiran.caresphere_backend.Repo.RoomRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RoomService {

    @Autowired
    private RoomRepo roomRepo;

    public List<Room> findAllRooms() {
        return roomRepo.findAll();
    }

    public Room findRoomById(Integer id) {
        return roomRepo.findById(id).orElse(null);
    }

    public void  saveRoom(Room room) {
        roomRepo.save(room);
    }

    public void deleteRoomById(Integer id) {
        roomRepo.deleteById(id);
    }

    public Room updateRoom(Room room, Integer id) {
        Room existingRoom = roomRepo.findById(id).orElseThrow(()->new RuntimeException("Room not found"));
        return  roomRepo.save(room);
    }
}
